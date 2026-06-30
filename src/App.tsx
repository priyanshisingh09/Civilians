import React, { useState, useEffect, useMemo } from 'react';
import { 
  auth, 
  db, 
  onSnapshot, 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  addDoc,
  updateDoc, 
  arrayUnion, 
  increment,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  handleFirestoreError,
  OperationType
} from './lib/firebase';
import { Complaint, UserProfile, Comment, NotificationItem, RewardTransaction, ComplaintStatus, VerificationProof, RedeemedVoucher, RewardItem } from './types';
import { seedDatabaseIfEmpty, formatRelativeTime, formatCategory, getSeverityBadgeColor, getStatusBadgeColor } from './lib/utils';
import Navbar from './components/Navbar';
import ReportIssue from './components/ReportIssue';
import InteractiveMap from './components/InteractiveMap';
import Analytics from './components/Analytics';
import Gamification from './components/Gamification';
import Chatbot from './components/Chatbot';
import AuthorityView from './components/AuthorityView';

import { 
  Shield, MapPin, Eye, ThumbsUp, MessageSquare, Clock, CheckCircle2, AlertCircle, 
  Check, ArrowRight, Star, ShieldAlert, Sparkles, Trophy, Loader2, PlaySquare, ChevronRight, Filter,
  List, Table, Search, ArrowUpDown, ChevronDown, ChevronUp, RefreshCw, AlertTriangle, SlidersHorizontal,
  Video, Gift, QrCode, Megaphone, Percent, Plane, Calculator, ShieldCheck, Wifi, HandHeart, Users
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isRegister, setIsRegister] = useState(false);

  // Authentication fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleInput, setRoleInput] = useState<'citizen' | 'official'>('citizen');

  // App States
  const [activeTab, setActiveTab] = useState('dashboard');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [commentsMap, setCommentsMap] = useState<Record<string, Comment[]>>({});
  const [proofsMap, setProofsMap] = useState<Record<string, VerificationProof[]>>({});
  const [redeemedVouchers, setRedeemedVouchers] = useState<RedeemedVoucher[]>([]);
  const [activeComplaintDetailsId, setActiveComplaintDetailsId] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState('');

  // Feed Filter States
  const [feedCategory, setFeedCategory] = useState<string>('all');
  const [feedStatus, setFeedStatus] = useState<string>('all');
  const [feedSearchText, setFeedSearchText] = useState<string>('');
  const [feedSortBy, setFeedSortBy] = useState<string>('priority_desc');
  const [feedCurrentPage, setFeedCurrentPage] = useState<number>(1);
  const [feedPageSize, setFeedPageSize] = useState<number>(5);
  const [dashboardViewLayout, setDashboardViewLayout] = useState<'cards' | 'table'>('table');

  // Resolution Feedbacks
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSelectedTags, setFeedbackSelectedTags] = useState<string[]>([]);

  // Language Support State
  const [currentLanguage, setCurrentLanguage] = useState<'en' | 'hi' | 'es' | 'fr' | 'te'>('en');

  // Accessibility State
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [dyslexicFont, setDyslexicFont] = useState(false);
  const [textToSpeech, setTextToSpeech] = useState(false);

  // Drone scanning states
  const [droneScanningId, setDroneScanningId] = useState<string | null>(null);
  const [activeDroneScanFinished, setActiveDroneScanFinished] = useState<Record<string, boolean>>({});

  // Volunteer simulation states
  const [volunteeredComplaints, setVolunteeredComplaints] = useState<string[]>([]);

  const TRANSLATIONS: Record<string, Record<string, string>> = {
    en: {
      dashboard: "Dashboard",
      reportIssue: "Report Issue",
      interactiveMap: "Interactive Map",
      predictiveAnalytics: "Predictive Analytics",
      gamification: "Gamification",
      aiCopilot: "AI Copilot",
      welcome: "CivicHero AI Platform",
      subWelcome: "Report, verify, track, and resolve local civic issues.",
      status: "Status",
      search: "Search complaints...",
      category: "Category",
      severity: "Severity",
      upvote: "Support Issue",
      verify: "Verify Issue Nearby",
      submit: "Submit Complaint",
      backButton: "Back to Complaint Feed"
    },
    hi: {
      dashboard: "डैशबोर्ड",
      reportIssue: "समस्या रिपोर्ट करें",
      interactiveMap: "इंटरैक्टिव मानचित्र",
      predictiveAnalytics: "पूर्वानुमानित विश्लेषण",
      gamification: "गेमीफिकेशन और पुरस्कार",
      aiCopilot: "एआई कोपायलट",
      welcome: "सिविकहीरो एआई प्लेटफॉर्म",
      subWelcome: "स्थानीय नागरिक मुद्दों की रिपोर्ट करें, सत्यापित करें, ट्रैक करें और उनका समाधान करें।",
      status: "स्थिति",
      search: "शिकायतों की खोज करें...",
      category: "श्रेणी",
      severity: "तीव्रता",
      upvote: "मुद्दे का समर्थन करें",
      verify: "आसपास के मुद्दे को सत्यापित करें",
      submit: "शिकायत दर्ज करें",
      backButton: "शिकायत सूची पर वापस जाएं"
    },
    es: {
      dashboard: "Tablero",
      reportIssue: "Reportar Problema",
      interactiveMap: "Mapa Interactivo",
      predictiveAnalytics: "Análisis Predictivo",
      gamification: "Gamificación",
      aiCopilot: "Copiloto IA",
      welcome: "Plataforma CivicHero IA",
      subWelcome: "Reporte, verifique, rastree y resuelva problemas cívicos locales.",
      status: "Estado",
      search: "Buscar quejas...",
      category: "Categoría",
      severity: "Severidad",
      upvote: "Apoyar Problema",
      verify: "Verificar Problema Cercano",
      submit: "Enviar Queja",
      backButton: "Volver al Feed de Quejas"
    },
    fr: {
      dashboard: "Tableau de Bord",
      reportIssue: "Signaler un Problème",
      interactiveMap: "Carte Interactive",
      predictiveAnalytics: "Analyses Prédictives",
      gamification: "Gamification",
      aiCopilot: "Copilote IA",
      welcome: "Plateforme CivicHero IA",
      subWelcome: "Signalez, vérifiez, suivez et résolvez les problèmes civiques locaux.",
      status: "Statut",
      search: "Rechercher des plaintes...",
      category: "Catégorie",
      severity: "Gravité",
      upvote: "Soutenir le problème",
      verify: "Vérifier le problème à proximité",
      submit: "Soumettre la plainte",
      backButton: "Retour au Flux"
    },
    te: {
      dashboard: "డాష్‌బోర్డ్",
      reportIssue: "సమస్యను నివేదించండి",
      interactiveMap: "ఇంటరాక్టివ్ మ్యాప్",
      predictiveAnalytics: "అంచనా విశ్లేషణ",
      gamification: "గేమిఫికేషన్",
      aiCopilot: "AI కోపైలట్",
      welcome: "సివిక్‌హీరో AI ప్లాట్‌ఫాం",
      subWelcome: "స్థానిక పౌర సమస్యలను నివేదించండి, ధృవీకరించండి, ట్రాక్ చేయండి మరియు పరిష్కరించండి.",
      status: "స్థితి",
      search: "ఫిర్యాదులను శోధించండి...",
      category: "వర్గం",
      severity: "తీవ్రత",
      upvote: "సమస్యకు మద్దతు ఇవ్వండి",
      verify: "సమీప సమస్యను ధృవీకరించండి",
      submit: "ఫిర్యాదు సమర్పించండి",
      backButton: "తిరిగి జాబितాకు"
    }
  };

  const t = (key: string, textOverride?: string) => {
    if (currentLanguage === 'en') return textOverride || TRANSLATIONS.en[key] || key;
    
    if (textOverride) {
      if (currentLanguage === 'hi') return `[अनुवादित] ${textOverride.replace(/road/gi, "सड़क").replace(/pothole/gi, "गड्ढा").replace(/garbage/gi, "कचरा").replace(/water/gi, "पानी").replace(/leak/gi, "रिसाव")}`;
      if (currentLanguage === 'es') return `[Traducido] ${textOverride.replace(/road/gi, "calle").replace(/pothole/gi, "bache").replace(/garbage/gi, "basura").replace(/water/gi, "agua").replace(/leak/gi, "fuga")}`;
      if (currentLanguage === 'fr') return `[Traduit] ${textOverride.replace(/road/gi, "route").replace(/pothole/gi, "nid-de-poule").replace(/garbage/gi, "déchets").replace(/water/gi, "eau").replace(/leak/gi, "fuite")}`;
      if (currentLanguage === 'te') return `[అనువదించబడింది] ${textOverride.replace(/road/gi, "రహదారి").replace(/pothole/gi, "గుంత").replace(/garbage/gi, "చెత్త").replace(/water/gi, "నీరు").replace(/leak/gi, "లీకేజీ")}`;
    }
    
    return TRANSLATIONS[currentLanguage]?.[key] || TRANSLATIONS.en[key] || key;
  };

  const speakText = (text: string) => {
    if (!textToSpeech) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech Synthesis error:", err);
    }
  };

  useEffect(() => {
    if (activeComplaintDetailsId) {
      const activeComplaint = complaints.find(c => c.id === activeComplaintDetailsId);
      if (activeComplaint) {
        speakText(`Viewing detailed incident report: ${activeComplaint.title}. Status is ${activeComplaint.status}. Department assigned is ${activeComplaint.department}. Severity rating is ${activeComplaint.severity}. Description is: ${activeComplaint.description}`);
      }
    }
  }, [activeComplaintDetailsId, textToSpeech, complaints]);

  // Proof states for verification form
  const [proofComment, setProofComment] = useState('');
  const [proofMediaUrl, setProofMediaUrl] = useState('');
  const [proofMediaType, setProofMediaType] = useState<'image' | 'video'>('image');
  const [activeProofFormId, setActiveProofFormId] = useState<string | null>(null);
  const [isAlertDismissed, setIsAlertDismissed] = useState(false);

  // 1. Monitor Authentication State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthLoading(true);
      if (firebaseUser) {
        try {
          // Fetch or create user profile in Firestore
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          let profile: UserProfile;
          if (userDoc.exists()) {
            profile = userDoc.data() as UserProfile;
          } else {
            // Fallback if document wasn't created in registration (e.g. Google Sign-In)
            profile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || displayName || 'Citizen Hero',
              role: roleInput,
              points: 25, // Starting points
              badges: ['badge_newcomer'],
              joinedAt: new Date(),
              ward: 'Downtown Ward'
            };
            await setDoc(userDocRef, profile);
          }
          setUser(profile);
          
          // Seed initial database once logged in successfully
          seedDatabaseIfEmpty();
        } catch (err) {
          console.error("Auth state loading error:", err);
          handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [displayName, roleInput]);

  // 2. Real-time Firestore sync & Seeding
  useEffect(() => {
    if (!user) {
      setComplaints([]);
      setCommentsMap({});
      setProofsMap({});
      setRedeemedVouchers([]);
      return;
    }

    // Listen to real-time changes of all complaints
    const unsubscribeComplaints = onSnapshot(collection(db, 'complaints'), (snapshot) => {
      const list: Complaint[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Complaint);
      });
      // Sort by latest created
      list.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });
      setComplaints(list);
    }, (error) => {
      console.error("Firestore listening error for complaints:", error);
      handleFirestoreError(error, OperationType.LIST, 'complaints');
    });

    // Listen to comments
    const unsubscribeComments = onSnapshot(collection(db, 'comments'), (snapshot) => {
      const map: Record<string, Comment[]> = {};
      snapshot.forEach((doc) => {
        const comment = { id: doc.id, ...doc.data() } as Comment;
        if (!map[comment.complaintId]) {
          map[comment.complaintId] = [];
        }
        map[comment.complaintId].push(comment);
      });
      // Sort comments by oldest first
      Object.keys(map).forEach(key => {
        map[key].sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return dateA.getTime() - dateB.getTime();
        });
      });
      setCommentsMap(map);
    }, (error) => {
      console.error("Firestore listening error for comments:", error);
      handleFirestoreError(error, OperationType.LIST, 'comments');
    });

    // Listen to verification proofs
    const unsubscribeProofs = onSnapshot(collection(db, 'verificationProofs'), (snapshot) => {
      const map: Record<string, VerificationProof[]> = {};
      snapshot.forEach((doc) => {
        const proof = { id: doc.id, ...doc.data() } as VerificationProof;
        if (!map[proof.complaintId]) {
          map[proof.complaintId] = [];
        }
        map[proof.complaintId].push(proof);
      });
      // Sort proofs by latest first
      Object.keys(map).forEach(key => {
        map[key].sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        });
      });
      setProofsMap(map);
    }, (error) => {
      console.error("Firestore listening error for verificationProofs:", error);
      handleFirestoreError(error, OperationType.LIST, 'verificationProofs');
    });

    // Listen to redeemed vouchers
    const unsubscribeVouchers = onSnapshot(collection(db, 'redeemedVouchers'), (snapshot) => {
      const list: RedeemedVoucher[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as RedeemedVoucher);
      });
      // Sort by newest redeemed
      list.sort((a, b) => {
        const dateA = a.redeemedAt?.toDate ? a.redeemedAt.toDate() : new Date(a.redeemedAt);
        const dateB = b.redeemedAt?.toDate ? b.redeemedAt.toDate() : new Date(b.redeemedAt);
        return dateB.getTime() - dateA.getTime();
      });
      setRedeemedVouchers(list);
    }, (error) => {
      console.error("Firestore listening error for redeemedVouchers:", error);
      handleFirestoreError(error, OperationType.LIST, 'redeemedVouchers');
    });

    return () => {
      unsubscribeComplaints();
      unsubscribeComments();
      unsubscribeProofs();
      unsubscribeVouchers();
    };
  }, [user]);

  // 3. User Authentication handlers
  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error(err);
      alert(`Google Authentication Error: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setAuthLoading(true);

    try {
      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const profile: UserProfile = {
          uid: cred.user.uid,
          email,
          displayName: displayName || 'Citizen Hero',
          role: roleInput,
          points: 25,
          badges: ['badge_newcomer'],
          joinedAt: new Date(),
          ward: 'Downtown Ward'
        };
        await setDoc(doc(db, 'users', cred.user.uid), profile);
        setUser(profile);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Authentication Error: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
  };

  // Toggle citizen/official roles for evaluation
  const handleSwitchRole = async () => {
    if (!user) return;
    const nextRole = user.role === 'citizen' ? 'official' : 'citizen';
    try {
      const updatedProfile = { ...user, role: nextRole };
      await updateDoc(doc(db, 'users', user.uid), { role: nextRole });
      setUser(updatedProfile);
      alert(`Switched workspace simulation role to: ${nextRole.toUpperCase()}`);
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  // 4. Complaint Action handlers
  const handleUpvote = async (complaintId: string) => {
    if (!user) return;
    const complaint = complaints.find(c => c.id === complaintId);
    if (!complaint) return;

    if (complaint.verifiedBy?.includes(user.uid)) {
      alert("You have already supported or verified this issue.");
      return;
    }

    try {
      // Add user to verified list and increment votes
      await updateDoc(doc(db, 'complaints', complaintId), {
        votes: increment(1),
        verifiedBy: arrayUnion(user.uid)
      });

      // Award +5 points for supporting an issue
      await updateDoc(doc(db, 'users', user.uid), {
        points: increment(5)
      });

      setUser(prev => prev ? { ...prev, points: prev.points + 5 } : null);

      await addDoc(collection(db, 'rewards'), {
        userId: user.uid,
        pointsAdded: 5,
        reason: `Upvoted civic report: ${complaint.title}`,
        createdAt: new Date()
      });

      alert("Thank you! You upvoted this issue and earned +5 Civic Points.");
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.WRITE, `complaints/${complaintId}`);
    }
  };

  const handleVerify = async (complaintId: string) => {
    if (!user) return;
    const complaint = complaints.find(c => c.id === complaintId);
    if (!complaint) return;

    if (complaint.verifiedBy?.includes(user.uid)) {
      alert("You have already supported or verified this issue.");
      return;
    }

    try {
      // Add user to verified list and increment votes
      await updateDoc(doc(db, 'complaints', complaintId), {
        votes: increment(1),
        verifiedBy: arrayUnion(user.uid)
      });

      // Award +15 points for verifying an issue
      await updateDoc(doc(db, 'users', user.uid), {
        points: increment(15)
      });

      setUser(prev => prev ? { ...prev, points: prev.points + 15 } : null);

      await addDoc(collection(db, 'rewards'), {
        userId: user.uid,
        pointsAdded: 15,
        reason: `Verified civic report: ${complaint.title}`,
        createdAt: new Date()
      });

      alert("Thank you! You verified this issue as a nearby resident and earned +15 Civic Points!");
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.WRITE, `complaints/${complaintId}`);
    }
  };

  const handleSubmitVerificationProof = async (complaintId: string, mediaUrl: string, mediaType: 'image' | 'video', comment: string) => {
    if (!user) return;
    const complaint = complaints.find(c => c.id === complaintId);
    if (!complaint) return;

    if (complaint.verifiedBy?.includes(user.uid)) {
      alert("You have already supported or verified this issue.");
      return;
    }

    try {
      await addDoc(collection(db, 'verificationProofs'), {
        complaintId,
        userId: user.uid,
        userName: user.displayName || 'Citizen Hero',
        userRole: user.role,
        mediaUrl: mediaUrl || 'https://images.unsplash.com/photo-1599740831146-80a6b7cd0406?auto=format&fit=crop&q=80&w=600',
        mediaType,
        comment: comment || 'Verified nearby in person.',
        createdAt: new Date()
      });

      await updateDoc(doc(db, 'complaints', complaintId), {
        votes: increment(1),
        verifiedBy: arrayUnion(user.uid)
      });

      await updateDoc(doc(db, 'users', user.uid), {
        points: increment(25)
      });

      setUser(prev => prev ? { ...prev, points: prev.points + 25 } : null);

      await addDoc(collection(db, 'rewards'), {
        userId: user.uid,
        pointsAdded: 25,
        reason: `Verified with proof: ${complaint.title}`,
        createdAt: new Date()
      });

      alert("Thank you! Your media verification proof has been logged. You earned +25 Civic Points!");
      setProofComment('');
      setProofMediaUrl('');
      setActiveProofFormId(null);
    } catch (e: any) {
      console.error(e);
      alert(`Verification failed: ${e.message}`);
    }
  };

  const handleRedeemReward = async (itemId: string, name: string, cost: number) => {
    if (!user) return;
    if (user.points < cost) {
      alert("Insufficient points balance!");
      return;
    }

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        points: increment(-cost)
      });

      const code = `CV-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      
      await addDoc(collection(db, 'redeemedVouchers'), {
        userId: user.uid,
        itemId,
        itemName: name,
        cost,
        code,
        redeemedAt: new Date(),
        status: 'active'
      });

      await addDoc(collection(db, 'rewards'), {
        userId: user.uid,
        pointsAdded: -cost,
        reason: `Redeemed: ${name}`,
        createdAt: new Date()
      });

      setUser(prev => prev ? { ...prev, points: prev.points - cost } : null);

      alert(`Successfully redeemed! Voucher Code: ${code}. Check the 'My Redeemed Vouchers' folder in your rewards dashboard.`);
    } catch (e: any) {
      console.error(e);
      alert(`Redemption failed: ${e.message}`);
    }
  };

  const handleAddComment = async (complaintId: string) => {
    if (!user || !newCommentText.trim()) return;

    try {
      const commentData: Omit<Comment, 'id'> = {
        complaintId,
        userId: user.uid,
        userName: user.displayName,
        userRole: user.role,
        text: newCommentText,
        createdAt: new Date()
      };

      await addDoc(collection(db, 'comments'), commentData);
      
      // Update comment count on complaint
      await updateDoc(doc(db, 'complaints', complaintId), {
        commentsCount: increment(1)
      });

      setNewCommentText('');
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.CREATE, 'comments');
    }
  };

  // 5. Official Dispatch action handlers
  const handleUpdateStatus = async (
    complaintId: string, 
    status: ComplaintStatus, 
    resolutionSummary?: string, 
    resolutionImage?: string
  ) => {
    try {
      const updateData: any = { status };
      if (resolutionSummary) updateData.resolutionSummary = resolutionSummary;
      if (resolutionImage) updateData.resolutionImage = resolutionImage;

      await updateDoc(doc(db, 'complaints', complaintId), updateData);

      // Trigger automatic reward points to the reporter if resolved
      const complaint = complaints.find(c => c.id === complaintId);
      if (complaint && status === 'resolved') {
        const awardPoints = 50; // Award 50 points to the original reporter when resolved!
        await updateDoc(doc(db, 'users', complaint.reporterId), {
          points: increment(awardPoints)
        });

        await addDoc(collection(db, 'rewards'), {
          userId: complaint.reporterId,
          pointsAdded: awardPoints,
          reason: `Your reported issue was successfully repaired!: ${complaint.title}`,
          createdAt: new Date()
        });

        // Add a notification for the reporter
        await addDoc(collection(db, 'notifications'), {
          userId: complaint.reporterId,
          title: 'Issue Resolved & Closed!',
          message: `The department has successfully completed repairs on: ${complaint.title}. You earned +50 points!`,
          type: 'status_change',
          isRead: false,
          createdAt: new Date(),
          linkId: complaintId
        });
      }
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.UPDATE, `complaints/${complaintId}`);
    }
  };

  // 6. Citizen feedback resolution rating handler
  const handleSubmitFeedback = async (complaintId: string) => {
    try {
      await updateDoc(doc(db, 'complaints', complaintId), {
        feedbackRating,
        feedbackText,
        status: 'closed' // Close the case once feedback rating is provided
      });
      setFeedbackText('');
      alert("Thank you! Your feedback has been logged. This complaint is now fully completed.");
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.UPDATE, `complaints/${complaintId}`);
    }
  };

  // Enrich each complaint with a calculated priority AI Score and memoize them
  const processedComplaints = useMemo(() => {
    return complaints.map(c => {
      let severityVal = 1;
      if (c.severity === 'critical') severityVal = 4;
      else if (c.severity === 'high') severityVal = 3;
      else if (c.severity === 'medium') severityVal = 2;

      const createdDate = c.createdAt?.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
      const daysElapsed = Math.max((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24), 0.1);

      const aiScore = Number((severityVal * 2.5 + (c.votes || 0) * 0.5 + daysElapsed * 1.2).toFixed(1));
      return {
        ...c,
        aiScore
      };
    });
  }, [complaints]);

  // Apply filters and text search
  const filteredAndSortedComplaints = useMemo(() => {
    let result = [...processedComplaints];

    // Filter by Category
    if (feedCategory !== 'all') {
      result = result.filter(c => c.category === feedCategory);
    }

    // Filter by Status
    if (feedStatus !== 'all') {
      result = result.filter(c => c.status === feedStatus);
    }

    // Filter by Search Text (Case-insensitive match on Title, Description, Address, ID, Reporter Name, Department)
    if (feedSearchText.trim()) {
      const q = feedSearchText.toLowerCase();
      result = result.filter(c => 
        c.title.toLowerCase().includes(q) || 
        c.description.toLowerCase().includes(q) || 
        c.address.toLowerCase().includes(q) || 
        c.id.toLowerCase().includes(q) || 
        c.reporterName.toLowerCase().includes(q) || 
        c.category.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q)
      );
    }

    // Apply Sorting
    result.sort((a, b) => {
      const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
      const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);

      if (feedSortBy === 'date_desc') {
        return dateB.getTime() - dateA.getTime();
      }
      if (feedSortBy === 'date_asc') {
        return dateA.getTime() - dateB.getTime();
      }
      if (feedSortBy === 'priority_desc') {
        return b.aiScore - a.aiScore;
      }
      if (feedSortBy === 'priority_asc') {
        return a.aiScore - b.aiScore;
      }
      if (feedSortBy === 'votes_desc') {
        return (b.votes || 0) - (a.votes || 0);
      }
      if (feedSortBy === 'votes_asc') {
        return (a.votes || 0) - (b.votes || 0);
      }
      if (feedSortBy === 'severity_desc') {
        const severityWeight = { critical: 4, high: 3, medium: 2, low: 1 };
        return severityWeight[b.severity] - severityWeight[a.severity];
      }
      return 0;
    });

    return result;
  }, [processedComplaints, feedCategory, feedStatus, feedSearchText, feedSortBy]);

  // Pagination Compute
  const totalFilteredCount = filteredAndSortedComplaints.length;
  const totalPages = Math.ceil(totalFilteredCount / feedPageSize) || 1;
  const activePage = Math.min(feedCurrentPage, totalPages);

  const paginatedComplaints = useMemo(() => {
    const startIndex = (activePage - 1) * feedPageSize;
    return filteredAndSortedComplaints.slice(startIndex, startIndex + feedPageSize);
  }, [filteredAndSortedComplaints, activePage, feedPageSize]);

  // Reference for compatibility with previous layout elements
  const filteredComplaints = paginatedComplaints;

  // Render Login state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-center gap-3">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <span className="text-sm text-slate-400 font-mono tracking-wide">Loading Civilians Core Server...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Glow Spheres */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-[120px]" />

        <div className="max-w-md w-full bg-slate-900/80 border border-slate-800 backdrop-blur-lg rounded-2xl p-6 shadow-2xl relative">
          <div className="text-center space-y-2 mb-6">
            <div className="w-12 h-12 bg-gradient-to-tr from-blue-500 to-emerald-400 p-[1.5px] rounded-xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/15">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Shield className="w-6 h-6 text-blue-400 animate-pulse" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Civilians AI</h1>
            <p className="text-xs text-slate-400 max-w-[300px] mx-auto">Hyperlocal Community Problem Solver. Report road potholes, trash dumping, or broken streetlights instantly.</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Carlos Rivera"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-650 focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="citizen@centerville.org"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-650 focus:outline-none focus:border-blue-500 transition-all"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Security Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-650 focus:outline-none focus:border-blue-500 transition-all"
              />
            </div>

            {isRegister && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">User Role Class</label>
                <select
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value as 'citizen' | 'official')}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="citizen">Citizen Hero (Report & Verify)</option>
                  <option value="official">Municipal Authority Supervisor</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold py-2.5 rounded-lg shadow-lg shadow-blue-500/10 hover:scale-[1.01] transition-all"
            >
              {isRegister ? 'Register & Begin' : 'Secure Login'}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-slate-900 px-2 text-slate-500 font-mono">OR</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="text-center mt-4">
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="text-[11px] text-blue-400 hover:text-blue-300 hover:underline transition-all"
            >
              {isRegister ? 'Already have a secure key? Login' : "Don't have an account? Sign Up"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active User Location
  const userGps = { latitude: 40.7128, longitude: -74.0060 }; // Centerville Default Coordinates

  // Shared Detail View Renderer
  const renderComplaintDetails = (c: Complaint) => {
    const comments = commentsMap[c.id] || [];
    const proofs = proofsMap[c.id] || [];

    const getSlaInfo = () => {
      let hoursAllowed = 72; // default low
      if (c.severity === 'critical') hoursAllowed = 12;
      else if (c.severity === 'high') hoursAllowed = 24;
      else if (c.severity === 'medium') hoursAllowed = 48;

      const createdDate = c.createdAt?.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
      const deadline = new Date(createdDate.getTime() + hoursAllowed * 60 * 60 * 1000);
      const timeRemainingMs = deadline.getTime() - Date.now();
      const isOverdue = timeRemainingMs < 0;

      const totalMs = hoursAllowed * 60 * 60 * 1000;
      const elapsedMs = Date.now() - createdDate.getTime();
      const progressPercent = Math.min(Math.max((elapsedMs / totalMs) * 100, 0), 100);

      const formattedTimeRemaining = () => {
        if (isOverdue) {
          const absMins = Math.abs(Math.round(timeRemainingMs / (1000 * 60)));
          const hours = Math.floor(absMins / 60);
          const mins = absMins % 60;
          return `SLA Breach: Overdue by ${hours > 0 ? `${hours}h ` : ''}${mins}m`;
        } else {
          const absMins = Math.round(timeRemainingMs / (1000 * 60));
          const hours = Math.floor(absMins / 60);
          const mins = absMins % 60;
          return `SLA Target: ${hours > 0 ? `${hours}h ` : ''}${mins}m remaining`;
        }
      };

      return {
        hoursAllowed,
        deadline,
        isOverdue,
        progressPercent,
        text: formattedTimeRemaining()
      };
    };

    const sla = getSlaInfo();

    const VERIFICATION_SAMPLES = [
      {
        name: 'Close-up Photo Proof',
        url: 'https://images.unsplash.com/photo-1599740831146-80a6b7cd0406?auto=format&fit=crop&q=80&w=600',
        type: 'image' as const,
        comment: 'I can confirm this pothole is deep. Measured it at 12cm. Dangerous for motorbikes.'
      },
      {
        name: 'Video Walkthrough Proof',
        url: 'https://www.w3schools.com/html/mov_bbb.mp4',
        type: 'video' as const,
        comment: 'Recorded a short video walkthrough. The water is actively leaking and flooding the sidewalk.'
      },
      {
        name: 'Streetlight Night Proof',
        url: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&q=80&w=600',
        type: 'image' as const,
        comment: 'Walked past this light pole at 9 PM. It is completely dark. High safety risk.'
      }
    ];

    return (
      <div className="px-5 pb-5 border-t border-slate-150 pt-4 space-y-5 bg-slate-50/50 rounded-b-xl text-left relative">
        {/* Back Button on top left */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveComplaintDetailsId(null);
              speakText("Returned to main complaints list.");
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50/80 hover:bg-blue-100/60 px-3 py-1.5 rounded-lg border border-blue-200/50 transition-all shadow-xs cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            ⬅️ {t('backButton', 'Back to Complaint Feed')}
          </button>
          
          <div className="text-right">
            <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Currently Auditing Case</span>
            <span className="text-[10px] font-mono font-extrabold text-slate-700">ID: #{c.id.slice(0, 8).toUpperCase()}</span>
          </div>
        </div>

        {/* Immersive 2-Column Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* LEFT COLUMN: Description, QR Tracking, AI Veracity Check, IoT Integration, Drone Scanner */}
          <div className="space-y-4">
            {/* Detailed Description Panel with QR Tracking */}
            <div className={`rounded-xl border p-4 text-left transition-all space-y-3.5 ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div>
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Detailed Incident Description</span>
                <p className="text-xs text-slate-700 leading-relaxed mt-1 font-semibold">{t('description', c.description)}</p>
              </div>
              
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-2 gap-2.5 flex-1">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-150">
                    <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Reported By</span>
                    <span className="text-xs font-extrabold text-slate-800 truncate block">{c.reporterName}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-150">
                    <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Sector Department</span>
                    <span className="text-[11px] font-extrabold text-slate-800 leading-none truncate block">{c.department}</span>
                  </div>
                </div>

                {/* QR Tracking Code */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 flex items-center gap-2 shrink-0">
                  <QrCode className="w-8 h-8 text-slate-800" />
                  <div className="leading-none">
                    <span className="text-[7px] font-mono text-slate-400 block font-bold uppercase">Tracking QR</span>
                    <span className="text-[9px] font-mono font-extrabold text-blue-600">#{c.id.slice(0, 6).toUpperCase()}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
                <div className="bg-blue-50 border border-blue-100 p-2 rounded-lg">
                  <span className="text-[7.5px] font-mono text-blue-500 uppercase block">AI Category Match</span>
                  <span className="font-extrabold font-mono text-blue-700">{(c.confidence * 100).toFixed(0)}% Confident</span>
                </div>
                <div className="bg-orange-50 border border-orange-100 p-2 rounded-lg">
                  <span className="text-[7.5px] font-mono text-orange-500 uppercase block">AI Severity Match</span>
                  <span className="font-extrabold font-mono text-orange-700">{(c.severityConfidence * 100).toFixed(0)}% Confident</span>
                </div>
              </div>
            </div>

            {/* AI Veracity Check & Fake Report Audit */}
            <div className={`rounded-xl border p-3.5 text-left transition-all relative overflow-hidden ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-emerald-50/40 border-emerald-100 shadow-xs'
            }`}>
              <div className="absolute top-3 right-3 flex items-center gap-1 text-emerald-700 font-mono text-[8px] font-extrabold">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                METADATA GENUINE
              </div>
              <h5 className="text-xs font-bold flex items-center gap-1.5 text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                AI Fake Report Detection Audit
              </h5>
              <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                <div className="bg-white/90 rounded-lg p-2 border border-emerald-100">
                  <span className="text-[7.5px] font-mono text-slate-450 uppercase block">Authenticity Index</span>
                  <span className="text-xs font-extrabold font-mono text-emerald-700">{c.aiVeracityScore || '96.8'}% Verified</span>
                </div>
                <div className="bg-white/90 rounded-lg p-2 border border-emerald-100">
                  <span className="text-[7.5px] font-mono text-slate-450 uppercase block">Tamper Check</span>
                  <span className="text-[10px] font-bold text-slate-700 font-mono">Pixel EXIF Consistent</span>
                </div>
              </div>
            </div>

            {/* IoT Sensor Live Telemetry */}
            <div className={`rounded-xl border p-3.5 text-left transition-all space-y-2.5 ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-white border-slate-200 shadow-xs'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                  <h5 className="text-xs font-bold flex items-center gap-1.5 text-slate-800">
                    <Wifi className="w-4 h-4 text-blue-500" />
                    IoT Local Sensor Integration
                  </h5>
                </div>
                <span className="text-[7.5px] font-mono text-slate-400 uppercase font-bold">Active Stream</span>
              </div>

              <div className="bg-slate-50 border border-slate-150 rounded-lg p-2 flex justify-between items-center gap-4 text-[10px]">
                <div className="leading-tight">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Sensor Device Node</span>
                  <span className="font-mono font-extrabold text-slate-700">{c.iotSensorId || 'Ambient Node #AC-81'}</span>
                </div>
                <div className="text-right leading-tight max-w-[65%]">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Active Telemetry Diagnostics</span>
                  <p className="font-mono font-semibold text-blue-600 truncate">{c.iotTelemetryReading || 'PM2.5: 14µg/m³ (Good). Ambient vibration: 0.1G.'}</p>
                </div>
              </div>
            </div>

            {/* Drone Orthomosaic Scan Board */}
            <div className={`rounded-xl border p-4 text-left transition-all relative overflow-hidden ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-slate-900 border-slate-800 text-slate-100'
            }`}>
              <div className="absolute top-2.5 right-3.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[7.5px] font-mono font-bold tracking-wider uppercase text-emerald-400">Drone Airspace Cleared</span>
              </div>
              <h5 className="text-xs font-bold font-sans flex items-center gap-1.5 text-amber-400">
                <Plane className="w-4 h-4 animate-bounce text-amber-400" />
                Drone Image & Wide-Area Assessment
              </h5>
              <p className="text-[10px] text-slate-450 mt-0.5">Deploy high-resolution orthomosaic drone scans for complete large-area structural checks.</p>

              {activeDroneScanFinished[c.id] || c.droneScanAltitude ? (
                <div className="mt-3 space-y-3 animate-fade-in">
                  {/* Visual Scanning Viewport Mockup */}
                  <div className="relative h-40 rounded-lg overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center">
                    <img
                      referrerPolicy="no-referrer"
                      src={
                        c.category === 'pothole' || c.category === 'road_damage'
                          ? "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600"
                          : c.category === 'water_leakage'
                          ? "https://images.unsplash.com/photo-1542013936693-8848e57423e3?auto=format&fit=crop&q=80&w=600"
                          : "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&q=80&w=600"
                      }
                      alt="Drone Scan Aerial orthomosaic"
                      className="w-full h-full object-cover opacity-60"
                    />
                    {/* Scanning radar sweep animation */}
                    <div className="absolute inset-0 bg-gradient-to-b from-blue-500/0 via-blue-500/20 to-blue-500/0 animate-pulse pointer-events-none border-b border-blue-500/40" />
                    <div className="absolute inset-0 border-[2px] border-dashed border-red-500/50 m-4 flex items-center justify-center">
                      <div className="text-[10px] font-mono font-bold text-red-500 uppercase bg-black/85 px-2 py-0.5 rounded shadow">
                        TARGET AREA ASSESSMENT: {c.droneScanHeatmapArea || '4.2 sq. meters'}
                      </div>
                    </div>
                    {/* Compass HUD overlay */}
                    <div className="absolute bottom-1 right-2 text-[8px] font-mono text-slate-300 bg-slate-950/80 px-1.5 py-0.5 rounded">
                      ALT: {c.droneScanAltitude || 45}m | RES: {c.droneScanResolution || '8K Orthomosaic'}
                    </div>
                    <div className="absolute top-2 left-2 text-[8px] font-mono text-slate-300 bg-slate-950/80 px-1.5 py-0.5 rounded">
                      LAT: {c.latitude.toFixed(4)} | LNG: {c.longitude.toFixed(4)}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                    <div className="bg-slate-950 p-2 rounded border border-slate-800">
                      <span className="text-slate-450 block text-[7.5px]">DAMAGE HEATMAP</span>
                      <span className="text-amber-500 font-bold">Class-4 Severe Defect</span>
                    </div>
                    <div className="bg-slate-950 p-2 rounded border border-slate-800">
                      <span className="text-slate-450 block text-[7.5px]">GIS MAP INTEGRATION</span>
                      <span className="text-emerald-500 font-bold">Orthogonal CAD Valid</span>
                    </div>
                  </div>
                </div>
              ) : droneScanningId === c.id ? (
                <div className="mt-4 py-8 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-9 h-9 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <div className="space-y-1">
                    <p className="text-xs font-mono font-bold text-amber-500 animate-pulse">DRONE RECONNAISSANCE SQUAD DEPLOYING...</p>
                    <p className="text-[9px] text-slate-500">Connecting telemetry feed and starting 3D terrain scan...</p>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <button
                    onClick={() => {
                      setDroneScanningId(c.id);
                      setTimeout(() => {
                        setActiveDroneScanFinished(prev => ({ ...prev, [c.id]: true }));
                        setDroneScanningId(null);
                        speakText("Drone assessment complete. 8K orthomosaic thermal scan registered successfully.");
                      }, 2000);
                    }}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow cursor-pointer font-sans"
                  >
                    <Plane className="w-3.5 h-3.5 text-slate-950" />
                    Launch Drone Assessment Scan
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: SLA Metric, AI Cost Estimation, Attached Image, Before/After slider, NGO matching */}
          <div className="space-y-4">
            {/* Resolution SLA Progress Indicator */}
            <div className={`rounded-xl border p-3.5 shadow-xs transition-all ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-white border-slate-200'
            }`}>
              <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  Response SLA Metric
                </span>
                <span className={sla.isOverdue ? 'text-rose-600 font-extrabold animate-pulse' : 'text-blue-600 font-extrabold'}>
                  {sla.text}
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/55">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${sla.isOverdue ? 'bg-rose-500' : 'bg-blue-600'}`} 
                  style={{ width: `${sla.progressPercent}%` }} 
                />
              </div>
              <span className="text-[8px] text-slate-450 mt-1 block font-mono">
                SLA limit: {sla.hoursAllowed} hours based on {c.severity.toUpperCase()} severity ranking.
              </span>
            </div>

            {/* AI Generated Cost Estimation & Budget Breakouts */}
            <div className={`rounded-xl border p-4 text-left transition-all space-y-3 ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h5 className="text-xs font-bold flex items-center gap-1.5 text-blue-600">
                    <Calculator className="w-4 h-4 text-blue-500" />
                    AI-Generated Repair Cost Breakdown
                  </h5>
                  <p className="text-[10px] text-slate-550 leading-none mt-0.5">Municipal cost model based on active raw material rates.</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[8px] font-mono font-extrabold uppercase tracking-wider text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded block">Allocated Budget</span>
                  <span className="text-sm font-black text-slate-800 font-mono block mt-1">${c.allocatedBudgetTotal || 700}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-[10px]">
                <div className="bg-slate-50 border border-slate-150 p-2 rounded-lg">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Material Cost</span>
                  <span className="text-xs font-extrabold text-slate-700 font-mono">${c.estimatedCostMaterial || 300}</span>
                </div>
                <div className="bg-slate-50 border border-slate-150 p-2 rounded-lg">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Labor Indices</span>
                  <span className="text-xs font-extrabold text-slate-700 font-mono">${c.estimatedCostLabor || 250}</span>
                </div>
                <div className="bg-slate-50 border border-slate-150 p-2 rounded-lg">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Equipment/SLA</span>
                  <span className="text-xs font-extrabold text-slate-700 font-mono">${c.estimatedCostEquipment || 150}</span>
                </div>
              </div>

              <div className="bg-slate-50/50 p-2 rounded-lg border border-slate-150 flex items-center justify-between text-[10px] px-3">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <span>Estimated Completion Window:</span>
                </div>
                <span className="font-mono font-extrabold text-blue-700">{c.estimatedActiveRepairHours || 8} Work Hours</span>
              </div>
            </div>

            {/* Before / After completed repair comparison */}
            {c.afterImageUrl && (c.status === 'resolved' || c.status === 'closed') ? (
              <div className="space-y-2 text-left animate-fade-in">
                <span className="text-[9px] font-mono font-bold text-slate-450 uppercase tracking-widest block">Before & After Repair Slide Comparison</span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-slate-400 block uppercase">Reported (Before)</span>
                    <div className="h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <img referrerPolicy="no-referrer" src={c.imageUrls?.[0] || 'https://images.unsplash.com/photo-1599740831146-80a6b7cd0406?auto=format&fit=crop&q=80&w=600'} alt="Before repair" className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-emerald-600 block uppercase font-bold">Restored (After)</span>
                    <div className="h-28 rounded-lg overflow-hidden border border-emerald-200 ring-2 ring-emerald-500/10">
                      <img referrerPolicy="no-referrer" src={c.afterImageUrl} alt="After repair completed" className="w-full h-full object-cover" />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              c.imageUrls?.[0] && (
                <div>
                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block mb-1">Attached Incident Photo</span>
                  <div className="h-32 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative group">
                    <img referrerPolicy="no-referrer" src={c.imageUrls[0]} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white font-mono text-[9px] px-2 py-0.5 rounded-md flex items-center gap-1 backdrop-blur-xs">
                      <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" />
                      AI Vision Audited
                    </div>
                  </div>
                </div>
              )
            )}

            {/* NGO & Volunteer Initiatives */}
            <div className={`rounded-xl border p-4 text-left transition-all space-y-3 ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-gradient-to-r from-blue-50/50 via-indigo-50/30 to-blue-50/50 border-blue-150 shadow-sm'
            }`}>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h5 className="text-xs font-bold text-slate-850 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-indigo-500" />
                    NGO & Community Volunteer Drive
                  </h5>
                  <p className="text-[10px] text-slate-500 leading-tight">Matched NGO: <span className="font-extrabold text-indigo-600">{c.ngoMatchedName || 'Civic Action Alliance'}</span></p>
                </div>
                <div className="text-right shrink-0 leading-none">
                  <span className="text-[8px] font-mono text-indigo-600 block font-bold uppercase">Volunteers</span>
                  <span className="text-xs font-black font-mono text-slate-700">{(c.registeredVolunteersCount || 0) + (volunteeredComplaints.includes(c.id) ? 1 : 0)} Active</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-650 leading-relaxed bg-white/95 p-2 rounded-lg border border-indigo-100">{c.ngoActivityDescription || 'Providing tools, safety vests, and volunteer coordination for site restoration.'}</p>

              {volunteeredComplaints.includes(c.id) ? (
                <div className="bg-indigo-600 text-white font-bold rounded-lg py-1.5 text-center text-[10px] font-mono flex items-center justify-center gap-1.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  VOLUNTEER SLOT REGISTERED! (+35 Pts awarded)
                </div>
              ) : (
                <button
                  onClick={async () => {
                    setVolunteeredComplaints(prev => [...prev, c.id]);
                    try {
                      const rewardPoints = 35;
                      await addDoc(collection(db, 'rewards'), {
                        userId: user.uid,
                        pointsAdded: rewardPoints,
                        reason: `Volunteered for initiative: ${c.title}`,
                        createdAt: new Date()
                      });
                      alert(`Awesome! You registered to volunteer for this civic initiative! Awarded +${rewardPoints} points!`);
                      speakText(`Success! You signed up to volunteer. 35 points awarded.`);
                    } catch (err) {
                      console.error("Error volunteering:", err);
                    }
                  }}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-extrabold py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-xs hover:scale-[1.01] cursor-pointer"
                >
                  <HandHeart className="w-3.5 h-3.5" />
                  Sign Up as Volunteer (+35 Pts)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Timelines */}
        <div className="py-2.5 bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block mb-3 text-left">Live Issue Tracking Flow</span>
          
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-1 relative text-center">
            {/* Timeline line behind */}
            <div className="absolute top-3.5 left-[10%] right-[10%] h-[1px] bg-slate-200 -z-0 hidden sm:block" />
            
            {[
              { step: 'reported', label: 'Reported' },
              { step: 'ai_verified', label: 'AI Verified' },
              { step: 'assigned', label: 'Assigned' },
              { step: 'in_progress', label: 'In Progress' },
              { step: 'resolved', label: 'Resolved' },
              { step: 'closed', label: 'Closed' }
            ].map((flow, fIdx) => {
              const statusIndex = ['reported', 'ai_verified', 'assigned', 'in_progress', 'resolved', 'closed'].indexOf(c.status);
              const isPassed = fIdx <= statusIndex;
              const isCurrent = fIdx === statusIndex;

              return (
                <div key={flow.step} className="flex flex-col items-center gap-1.5 z-10">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
                    isCurrent ? 'bg-blue-600 border-blue-400 text-white shadow-sm shadow-blue-250 ring-4 ring-blue-500/10' :
                    isPassed ? 'bg-emerald-50 border-emerald-250 text-emerald-600' :
                    'bg-slate-50 border-slate-200 text-slate-400'
                  }`}>
                    {isPassed && !isCurrent ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                      <div className={`w-1.5 h-1.5 rounded-full ${isCurrent ? 'bg-white' : 'bg-current'}`} />
                    )}
                  </div>
                  <span className={`text-[8px] font-bold tracking-wider uppercase leading-none ${isCurrent ? 'text-blue-600 font-extrabold' : isPassed ? 'text-slate-650' : 'text-slate-400'}`}>{flow.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Community Actions Row */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 justify-start items-center">
          <button
            onClick={(e) => { e.stopPropagation(); handleUpvote(c.id); }}
            disabled={c.verifiedBy?.includes(user?.uid || '')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:scale-[1.01] ${
              c.verifiedBy?.includes(user?.uid || '')
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm cursor-pointer'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5 text-blue-500" />
            {c.verifiedBy?.includes(user?.uid || '') ? 'Upvoted (+5 Pts)' : 'Support Issue (+5 Pts)'}
          </button>

          <button
            onClick={(e) => { 
              e.stopPropagation(); 
              if (c.verifiedBy?.includes(user?.uid || '')) return;
              setActiveProofFormId(activeProofFormId === c.id ? null : c.id); 
            }}
            disabled={c.verifiedBy?.includes(user?.uid || '')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:scale-[1.01] ${
              c.verifiedBy?.includes(user?.uid || '')
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow shadow-blue-500/10 cursor-pointer'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {c.verifiedBy?.includes(user?.uid || '') ? 'Verified (+15 Pts)' : 'Verify Issue Nearby (+15 Pts / +25 with Proof)'}
          </button>
        </div>

        {/* Rich Verification Proof Submission Expander */}
        {activeProofFormId === c.id && (
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-4 shadow-sm text-left transition-all">
            <div className="flex items-start justify-between">
              <div>
                <h5 className="text-xs font-bold text-blue-850 flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-blue-600 animate-pulse" />
                  Attach Media Verification Proof
                </h5>
                <p className="text-[10px] text-slate-500">Provide an image or walkthrough video recording to verify this report at the location.</p>
              </div>
              <button 
                onClick={() => setActiveProofFormId(null)}
                className="text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase"
              >
                Cancel
              </button>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Select Test verification Proof Template</span>
              <div className="grid grid-cols-3 gap-2">
                {VERIFICATION_SAMPLES.map((sample) => (
                  <button
                    key={sample.name}
                    type="button"
                    onClick={() => {
                      setProofMediaUrl(sample.url);
                      setProofMediaType(sample.type);
                      setProofComment(sample.comment);
                    }}
                    className={`border rounded-lg p-2 text-left hover:border-blue-500 hover:bg-blue-100/30 transition-all cursor-pointer flex flex-col justify-between ${
                      proofMediaUrl === sample.url ? 'border-blue-500 bg-blue-100/40 shadow-xs' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span className="text-[9px] font-bold text-slate-800 truncate block w-full">{sample.name}</span>
                    <span className="text-[8px] text-slate-400 capitalize block mt-0.5">{sample.type} asset</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Input controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Custom Proof Media URL (Image or Direct MP4 Video)</label>
                <input 
                  type="text"
                  placeholder="https://example.com/proof.jpg or .mp4"
                  value={proofMediaUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProofMediaUrl(val);
                    if (val.endsWith('.mp4') || val.includes('mov_bbb') || val.includes('video')) {
                      setProofMediaType('video');
                    } else {
                      setProofMediaType('image');
                    }
                  }}
                  className="w-full bg-white border border-slate-250 rounded-lg px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Media File Type</label>
                <select
                  value={proofMediaType}
                  onChange={(e) => setProofMediaType(e.target.value as 'image' | 'video')}
                  className="w-full bg-white border border-slate-250 rounded-lg px-2 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
                >
                  <option value="image">Image Attachment</option>
                  <option value="video">Walkthrough Video</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Verification Observer Notes</label>
              <textarea
                rows={2}
                value={proofComment}
                onChange={(e) => setProofComment(e.target.value)}
                placeholder="Describe your active observations (e.g. verified this pothole is deep, water has flooded the pavement, active hazard is ongoing)..."
                className="w-full bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            {/* Submit proof button row */}
            <div className="flex justify-between items-center pt-2 border-t border-blue-200">
              <button
                type="button"
                onClick={() => {
                  handleVerify(c.id);
                  setActiveProofFormId(null);
                }}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-bold hover:underline transition-all cursor-pointer"
              >
                Skip media, do Quick Verify (+15 Pts)
              </button>

              <button
                type="button"
                onClick={() => handleSubmitVerificationProof(c.id, proofMediaUrl, proofMediaType, proofComment)}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-all shadow shadow-blue-500/10 hover:scale-[1.01]"
              >
                Log Verification Proof (+25 Pts)
              </button>
            </div>
          </div>
        )}

        {/* Verified Citizen Proofs & Videos feed section */}
        {proofs.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-slate-200 text-left">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-blue-500" />
              Citizen Media Proofs & Video Verifications ({proofs.length})
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {proofs.map((proof) => (
                <div key={proof.id} className="bg-white rounded-xl p-3 border border-slate-200 flex flex-col justify-between shadow-xs gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-500 font-mono text-[9px]">
                      <span className="font-bold text-slate-700 flex items-center gap-1">
                        {proof.userName}
                        <span className="text-[7px] text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-150 uppercase font-bold">Verified Reporter</span>
                      </span>
                      <span>{formatRelativeTime(proof.createdAt)}</span>
                    </div>
                    <p className="text-[11px] text-slate-650 leading-relaxed font-medium italic mt-1">"{proof.comment}"</p>
                  </div>

                  {proof.mediaUrl && (
                    <div className="mt-1">
                      {proof.mediaType === 'video' ? (
                        <div className="rounded-lg overflow-hidden border border-slate-250 shadow-sm relative bg-black">
                          <video 
                            src={proof.mediaUrl} 
                            controls 
                            className="w-full h-32 object-cover" 
                            preload="metadata" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="h-32 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative">
                          <img referrerPolicy="no-referrer" src={proof.mediaUrl} alt="Citizen proof" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Resolution summary for completed items */}
        {c.status === 'resolved' && !c.feedbackRating && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3 text-emerald-800 shadow-xs text-left">
            <div className="space-y-1">
              <h5 className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 animate-bounce" />
                Resolution Report Ready! Rate repairs:
              </h5>
              <p className="text-[10px] text-emerald-900 leading-normal">{c.resolutionSummary}</p>
            </div>

            {c.resolutionImage && (
              <div className="h-28 w-44 rounded-lg overflow-hidden border border-emerald-150">
                <img referrerPolicy="no-referrer" src={c.resolutionImage} alt="Repaired completion" className="w-full h-full object-cover" />
              </div>
            )}

            {/* Feedback submission */}
            <div className="space-y-2 pt-2 border-t border-emerald-200">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setFeedbackRating(stars); }}
                    className="text-amber-500 hover:scale-110 transition-all cursor-pointer"
                  >
                    <Star className={`w-5 h-5 ${feedbackRating >= stars ? 'fill-current' : 'stroke-current fill-none'}`} />
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="e.g., Road repaired perfectly, traffic flowing normally! Thanks."
                  className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={(e) => { e.stopPropagation(); handleSubmitFeedback(c.id); }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-1.5 rounded-lg cursor-pointer transition-all hover:scale-[1.01]"
                >
                  Close Issue
                </button>
              </div>
            </div>
          </div>
        )}

        {/* User comments feed section */}
        <div className="space-y-3 pt-3 border-t border-slate-200 text-left">
          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
            Community Comments & Discussion Threads ({comments.length})
          </span>

          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {comments.map((comment) => (
              <div key={comment.id} className="bg-white rounded-lg p-3 border border-slate-200 text-[11px] shadow-xs">
                <div className="flex justify-between text-slate-500 font-mono text-[9px] mb-1">
                  <span className="font-bold text-slate-700">{comment.userName} <span className="text-[8px] text-slate-450 capitalize bg-slate-100 px-1 py-0.5 rounded">({comment.userRole})</span></span>
                  <span>{formatRelativeTime(comment.createdAt)}</span>
                </div>
                <p className="text-slate-600 leading-normal">{comment.text}</p>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-[10px] text-slate-400 font-mono italic">No citizen comments posted on this incident yet.</p>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              placeholder="Add a comment to this report..."
              className="flex-1 bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 transition-all"
            />
            <button
              onClick={(e) => { e.stopPropagation(); handleAddComment(c.id); }}
              className="bg-slate-100 hover:bg-slate-150 border border-slate-250 text-slate-700 text-xs font-bold px-4 py-1.5 rounded-lg cursor-pointer transition-all"
            >
              Post Comment
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen flex flex-col transition-all selection:bg-blue-500 selection:text-white ${
      highContrast 
        ? 'bg-slate-950 text-yellow-400 border-yellow-400 border-4' 
        : 'bg-slate-50 text-slate-800'
    } ${
      dyslexicFont ? 'font-mono tracking-wide' : 'font-sans'
    } ${
      largeText ? 'text-lg font-medium' : 'text-sm'
    }`}>
      {/* Glow lines */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-blue-500/10 to-transparent pointer-events-none" />

      {/* Top Navigation */}
      <Navbar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onLogout={handleLogout} 
        onSwitchRole={handleSwitchRole} 
      />

      {/* Global Accessibility and Regional Language Control Bar */}
      <div className={`px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-4 transition-all z-40 ${
        highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-white border-slate-200 text-slate-600'
      }`}>
        {/* Left: Accessibility Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 mr-2">
            ♿ Accessibility Aids:
          </span>
          
          <button
            onClick={() => setLargeText(!largeText)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
              largeText 
                ? 'bg-blue-600 border-blue-500 text-white shadow-xs' 
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            Aa
            <span>{largeText ? 'Large Font Active' : 'Normal Font'}</span>
          </button>

          <button
            onClick={() => setHighContrast(!highContrast)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
              highContrast 
                ? 'bg-yellow-400 border-yellow-500 text-slate-950 shadow-xs' 
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            ☯
            <span>{highContrast ? 'High Contrast Active' : 'High Contrast'}</span>
          </button>

          <button
            onClick={() => setDyslexicFont(!dyslexicFont)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
              dyslexicFont 
                ? 'bg-purple-600 border-purple-500 text-white shadow-xs' 
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            🔠
            <span>{dyslexicFont ? 'Dyslexia Mono Active' : 'Dyslexia Friendly'}</span>
          </button>

          <button
            onClick={() => {
              const nextVal = !textToSpeech;
              setTextToSpeech(nextVal);
              if (nextVal) {
                speakText("Voice Guidance Screen Reader Active. Click any report to listen to detailed AI diagnostics and SLA targets.");
              } else {
                window.speechSynthesis.cancel();
              }
            }}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
              textToSpeech 
                ? 'bg-rose-600 border-rose-500 text-white shadow-xs animate-pulse' 
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            🔊
            <span>{textToSpeech ? 'Voice Screen Reader Active' : 'Voice Reader'}</span>
          </button>
        </div>

        {/* Right: Regional Language Selector */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
            🌐 Region Language / भाषा:
          </span>
          <select
            value={currentLanguage}
            onChange={(e) => {
              const nextLang = e.target.value as any;
              setCurrentLanguage(nextLang);
              if (textToSpeech) {
                if (nextLang === 'hi') speakText("भाषा हिंदी में बदली गई");
                else if (nextLang === 'es') speakText("Idioma cambiado a español");
                else if (nextLang === 'fr') speakText("Langue changée en français");
                else if (nextLang === 'te') speakText("భాష తెలుగులోకి మార్చబడింది");
                else speakText("Language changed to English");
              }
            }}
            className={`text-xs font-bold rounded-lg border px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer ${
              highContrast ? 'bg-slate-900 border-yellow-400 text-yellow-400' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <option value="en">English (US/UK)</option>
            <option value="hi">हिन्दी (Hindi - AI Translate)</option>
            <option value="es">Español (Spanish - AI Translate)</option>
            <option value="fr">Français (French - AI Translate)</option>
            <option value="te">తెలుగు (Telugu - AI Translate)</option>
          </select>
        </div>
      </div>

      <main className="flex-1">
        {/* Supervisor Portal State Override */}
        {user.role === 'official' ? (
          <AuthorityView 
            user={user} 
            complaints={complaints} 
            onUpdateStatus={handleUpdateStatus} 
          />
        ) : (
          /* Active Citizen Workspace Tabs */
          <>
            {activeTab === 'dashboard' && (
              <div id="citizen-dashboard" className="max-w-6xl mx-auto px-4 py-6 space-y-6">
                {/* Smart City Hazard & Weather Alert Grid */}
                {!isAlertDismissed && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-fade-in select-none">
                    {/* Municipal Broadcaster */}
                    <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/15 border border-amber-300/60 rounded-xl p-3.5 flex items-center justify-between gap-3 text-amber-900 shadow-xs relative">
                      <div className="flex items-start gap-3 overflow-hidden">
                        <div className="bg-amber-500 text-white rounded-lg p-1.5 shrink-0 animate-pulse mt-0.5">
                          <Megaphone className="w-4 h-4" />
                        </div>
                        <div className="text-left leading-snug">
                          <span className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-amber-700 block">Municipal Broadcast</span>
                          <p className="text-xs font-semibold mt-0.5">
                            Broad Street lane closures starting Wednesday morning for resurfacing. Water pressure alert resolved.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Weather-aware alerts: Warn about flood-prone roads */}
                    <div className="bg-gradient-to-r from-blue-500/10 to-blue-600/15 border border-blue-300/60 rounded-xl p-3.5 flex items-center justify-between gap-3 text-blue-900 shadow-xs relative">
                      <div className="flex items-start gap-3 overflow-hidden">
                        <div className="bg-blue-500 text-white rounded-lg p-1.5 shrink-0 mt-0.5 animate-bounce" style={{ animationDuration: '3s' }}>
                          <span className="text-sm font-sans leading-none">🌦</span>
                        </div>
                        <div className="text-left leading-snug">
                          <span className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-blue-700 block">Weather-Aware Alert</span>
                          <p className="text-xs font-semibold mt-0.5">
                            Heavy precipitation forecasted in 3 hours. Road flooding risks identified on Riverside Drive & low-lying channels.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Geofenced proximity alert */}
                    <div className="bg-gradient-to-r from-purple-500/10 to-purple-600/15 border border-purple-300/60 rounded-xl p-3.5 flex items-center justify-between gap-3 text-purple-900 shadow-xs relative">
                      <div className="flex items-start gap-3 overflow-hidden">
                        <div className="bg-purple-600 text-white rounded-lg p-1.5 shrink-0 mt-0.5 animate-pulse">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div className="text-left leading-snug">
                          <span className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-purple-700 block">Geofenced Proximity</span>
                          <p className="text-xs font-semibold mt-0.5">
                            2 critical road hazards reported within 250m of your GPS. Tap Map tab to locate nearby community issues.
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setIsAlertDismissed(true)}
                        className="absolute top-2 right-2 text-[10px] font-mono font-bold text-slate-400 hover:text-slate-800 uppercase"
                        title="Dismiss all alerts"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}

                {/* Hero Greeting Panel */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-slate-800 tracking-tight capitalize flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
                      Welcome back, {user.displayName}!
                    </h2>
                    <p className="text-xs text-slate-600 max-w-lg">
                      Centerville has completed **{complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length}** repair dispatches. Ensure your local block is verified to keep municipal dispatch trucks rolling!
                    </p>

                    <div className="flex gap-2 pt-3 flex-wrap">
                      <button 
                        onClick={() => setActiveTab('report')}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-1.5 rounded-lg shadow shadow-blue-500/10 hover:scale-[1.02] transition-all flex items-center gap-1.5"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Report Civic Issue
                      </button>
                      <button 
                        onClick={() => setActiveTab('chatbot')}
                        className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold px-4 py-1.5 rounded-lg hover:scale-[1.02] transition-all"
                      >
                        Consult AI Copilot
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 w-full md:w-auto shrink-0">
                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-650">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Leaderboard Points</span>
                      <span className="text-2xl font-extrabold font-mono text-amber-600">{user.points} pts</span>
                      <span className="text-[8px] text-slate-500 font-mono block mt-0.5">Ranked #5 globally</span>
                    </div>
                  </div>
                </div>

                {/* Sub layout: Feed List + Sidebar info */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column: Issues Feed list */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-sm text-left">
                      {/* Top Row: Title + Layout Switcher */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="space-y-0.5 text-left">
                          <h3 className="text-xs font-bold text-slate-550 uppercase tracking-widest flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
                            Community Dispatch Ledger & Registry
                          </h3>
                          <p className="text-[10px] text-slate-450 font-medium">Filter, search, sort, and paginate active reports in real time.</p>
                        </div>

                        {/* Layout Toggle Buttons */}
                        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => {
                              setDashboardViewLayout('table');
                              setFeedCurrentPage(1);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                              dashboardViewLayout === 'table'
                                ? 'bg-white text-blue-600 shadow-xs border border-slate-200/50'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                            title="Switch to Ledger Table"
                          >
                            <Table className="w-3.5 h-3.5" />
                            <span>Ledger Table</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDashboardViewLayout('cards');
                              setFeedCurrentPage(1);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                              dashboardViewLayout === 'cards'
                                ? 'bg-white text-blue-600 shadow-xs border border-slate-200/50'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                            title="Switch to Cards Feed"
                          >
                            <List className="w-3.5 h-3.5" />
                            <span>Cards Feed</span>
                          </button>
                        </div>
                      </div>

                      {/* Filters and Inputs Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 pt-1">
                        {/* Search Bar */}
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={feedSearchText}
                            onChange={(e) => {
                              setFeedSearchText(e.target.value);
                              setFeedCurrentPage(1); // reset to page 1
                            }}
                            placeholder="Search title, ID, address..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-medium"
                          />
                        </div>

                        {/* Category Selector */}
                        <div>
                          <select
                            value={feedCategory}
                            onChange={(e) => {
                              setFeedCategory(e.target.value);
                              setFeedCurrentPage(1); // reset to page 1
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                          >
                            <option value="all">Category: All</option>
                            <option value="pothole">Potholes</option>
                            <option value="garbage">Garbage / Trash</option>
                            <option value="water_leakage">Water Leakage</option>
                            <option value="broken_streetlight">Streetlights</option>
                            <option value="road_damage">Road Damage</option>
                            <option value="illegal_dumping">Illegal Dumping</option>
                            <option value="fallen_tree">Fallen Trees</option>
                            <option value="open_manhole">Open Manholes</option>
                            <option value="other">Other Hazards</option>
                          </select>
                        </div>

                        {/* Status Selector */}
                        <div>
                          <select
                            value={feedStatus}
                            onChange={(e) => {
                              setFeedStatus(e.target.value);
                              setFeedCurrentPage(1); // reset to page 1
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                          >
                            <option value="all">Status: All States</option>
                            <option value="reported">Reported</option>
                            <option value="ai_verified">AI Verified</option>
                            <option value="assigned">Assigned Dispatch</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed Cases</option>
                          </select>
                        </div>

                        {/* Sort By Selector */}
                        <div>
                          <select
                            value={feedSortBy}
                            onChange={(e) => setFeedSortBy(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                          >
                            <option value="priority_desc">Priority (AI Score)</option>
                            <option value="votes_desc">Most Support Votes</option>
                            <option value="date_desc">Reported (Newest)</option>
                            <option value="date_asc">Reported (Oldest)</option>
                            <option value="severity_desc">Severity Level</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {dashboardViewLayout === 'table' ? (
                      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-left">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none">
                                <th className="py-3 px-4 w-24">Case ID</th>
                                <th className="py-3 px-4 min-w-[180px]">Issue Title & Location</th>
                                <th className="py-3 px-4">Category</th>
                                <th className="py-3 px-4 hidden md:table-cell">Assigned Dept</th>
                                <th className="py-3 px-4">Severity</th>
                                <th className="py-3 px-4 text-center">AI Priority</th>
                                <th className="py-3 px-4 text-center">Votes</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {filteredComplaints.map((c) => {
                                const isExpanded = activeComplaintDetailsId === c.id;
                                return (
                                  <React.Fragment key={c.id}>
                                    <tr 
                                      className={`hover:bg-slate-50/80 transition-colors cursor-pointer group ${
                                        isExpanded ? 'bg-slate-50/50' : ''
                                      }`}
                                      onClick={() => setActiveComplaintDetailsId(isExpanded ? null : c.id)}
                                    >
                                      {/* Case ID */}
                                      <td className="py-3.5 px-4 font-mono text-slate-400 font-semibold">
                                        <div className="flex items-center gap-1">
                                          <ChevronRight className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isExpanded ? 'rotate-90 text-blue-500 font-bold' : ''}`} />
                                          #{c.id.slice(0, 6)}
                                        </div>
                                      </td>

                                      {/* Title & Address */}
                                      <td className="py-3.5 px-4">
                                        <div className="space-y-0.5 text-left">
                                          <p className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors leading-snug">{c.title}</p>
                                          <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                            {c.address}
                                          </p>
                                        </div>
                                      </td>

                                      {/* Category */}
                                      <td className="py-3.5 px-4">
                                        <span className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200/60 rounded-md px-1.5 py-0.5 text-[9px] font-bold text-slate-700 capitalize">
                                          {formatCategory(c.category)}
                                        </span>
                                      </td>

                                      {/* Department */}
                                      <td className="py-3.5 px-4 hidden md:table-cell">
                                        <span className="text-[10px] text-slate-550 font-medium">{c.department}</span>
                                      </td>

                                      {/* Severity Level */}
                                      <td className="py-3.5 px-4">
                                        <span className={`inline-flex items-center text-[9px] font-bold font-mono px-2 py-0.5 rounded border capitalize ${getSeverityBadgeColor(c.severity)}`}>
                                          {c.severity}
                                        </span>
                                      </td>

                                      {/* AI Priority Score */}
                                      <td className="py-3.5 px-4">
                                        <div className="flex flex-col items-center justify-center gap-1">
                                          <span className="font-mono font-bold text-[11px] text-blue-600">{c.aiScore}</span>
                                          <div className="w-12 bg-slate-100 rounded-full h-1 overflow-hidden border border-slate-200/50">
                                            <div 
                                              className="bg-blue-600 h-1 rounded-full" 
                                              style={{ width: `${Math.min((c.aiScore / 25) * 100, 100)}%` }}
                                            />
                                          </div>
                                        </div>
                                      </td>

                                      {/* Support Votes */}
                                      <td className="py-3.5 px-4 text-center">
                                        <span className="font-mono font-extrabold text-slate-700 text-xs bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200/60">{c.votes || 0}</span>
                                      </td>

                                      {/* Status Badge */}
                                      <td className="py-3.5 px-4">
                                        <span className={`inline-flex items-center text-[9px] font-bold font-mono px-2 py-0.5 rounded border capitalize ${getStatusBadgeColor(c.status)}`}>
                                          {c.status.replace('_', ' ')}
                                        </span>
                                      </td>

                                      {/* Quick Actions column */}
                                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-end gap-1.5">
                                          <button
                                            onClick={() => handleUpvote(c.id)}
                                            disabled={c.verifiedBy?.includes(user?.uid || '')}
                                            className={`p-1.5 rounded-lg border transition-all ${
                                              c.verifiedBy?.includes(user?.uid || '')
                                                ? 'bg-slate-50 border-slate-200 text-slate-300'
                                                : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-200 text-slate-600 hover:text-blue-600 cursor-pointer'
                                            }`}
                                            title="Support/Upvote Issue"
                                          >
                                            <ThumbsUp className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            onClick={() => handleVerify(c.id)}
                                            disabled={c.verifiedBy?.includes(user?.uid || '')}
                                            className={`p-1.5 rounded-lg transition-all ${
                                              c.verifiedBy?.includes(user?.uid || '')
                                                ? 'bg-slate-50 text-slate-300 border border-slate-200'
                                                : 'bg-blue-600 hover:bg-blue-500 text-white shadow shadow-blue-500/10 cursor-pointer'
                                            }`}
                                            title="Verify Nearby"
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>

                                    {/* Collapsible Accordion details row */}
                                    {isExpanded && (
                                      <tr className="bg-slate-50/40 border-b border-slate-200" onClick={(e) => e.stopPropagation()}>
                                        <td colSpan={9} className="p-0">
                                          {renderComplaintDetails(c)}
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {filteredComplaints.length === 0 && (
                          <div className="text-center py-12 bg-white border-t border-slate-100">
                            <AlertTriangle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-slate-500">No reports found matching filters</p>
                            <p className="text-xs text-slate-400 mt-1">Adjust search parameters or category filter dropdowns.</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredComplaints.map((c) => {
                          const isExpanded = activeComplaintDetailsId === c.id;
                          return (
                            <div 
                              key={c.id} 
                              className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-350 hover:shadow-md transition-all duration-200"
                            >
                              {/* Summary card header */}
                              <div 
                                onClick={() => setActiveComplaintDetailsId(isExpanded ? null : c.id)}
                                className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 cursor-pointer hover:bg-slate-50/40 transition-colors"
                              >
                                <div className="flex items-start gap-4">
                                  {c.imageUrls?.[0] && (
                                    <div className="h-12 w-12 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                                      <img referrerPolicy="no-referrer" src={c.imageUrls[0]} alt={c.title} className="w-full h-full object-cover" />
                                    </div>
                                  )}
                                  <div className="text-left text-left">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 rounded border ${getSeverityBadgeColor(c.severity)}`}>
                                        {c.severity}
                                      </span>
                                      <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 rounded border ${getStatusBadgeColor(c.status)}`}>
                                        {c.status.replace('_', ' ')}
                                      </span>
                                      <span className="text-[9px] font-mono text-slate-400">#{c.id.slice(0, 6)}</span>
                                      <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 font-mono font-mono">Priority Score: {c.aiScore}</span>
                                    </div>
                                    <h4 className="text-xs font-bold text-slate-800 mt-1 hover:text-blue-600 transition-all">{c.title}</h4>
                                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">{c.address}</p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4 self-end sm:self-auto shrink-0">
                                  <div className="text-right">
                                    <span className="text-[8px] font-mono text-slate-400 block uppercase">Community Votes</span>
                                    <span className="text-xs font-extrabold font-mono text-blue-600">{c.votes || 0} supporters</span>
                                  </div>
                                  <ChevronRight className={`w-4 h-4 text-slate-400 transition-all ${isExpanded ? 'rotate-90 text-blue-500 font-bold' : ''}`} />
                                </div>
                              </div>

                              {/* Expanded details */}
                              {isExpanded && renderComplaintDetails(c)}
                            </div>
                          );
                        })}

                        {filteredComplaints.length === 0 && (
                          <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl shadow-sm">
                            <AlertTriangle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-slate-500">No reports found matching filters</p>
                            <p className="text-xs text-slate-400 mt-1 font-medium">Try reporting a new complaint or resetting searches.</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Pagination Controls */}
                    {totalFilteredCount > 0 && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm select-none">
                        <div className="flex items-center gap-2 text-[11px] text-slate-550 font-mono">
                          <span>Showing</span>
                          <span className="font-bold text-slate-800">{(activePage - 1) * feedPageSize + 1}</span>
                          <span>to</span>
                          <span className="font-bold text-slate-800">{Math.min(activePage * feedPageSize, totalFilteredCount)}</span>
                          <span>of</span>
                          <span className="font-bold text-slate-800">{totalFilteredCount}</span>
                          <span>registered cases</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span>Rows per page:</span>
                            <select
                              value={feedPageSize}
                              onChange={(e) => {
                                setFeedPageSize(Number(e.target.value));
                                setFeedCurrentPage(1);
                              }}
                              className="bg-slate-50 border border-slate-200 rounded-md px-1.5 py-1 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                            >
                              <option value={5}>5</option>
                              <option value={10}>10</option>
                              <option value={20}>20</option>
                            </select>
                          </div>

                          <div className="flex items-center gap-1 font-mono">
                            <button
                              type="button"
                              onClick={() => setFeedCurrentPage(prev => Math.max(prev - 1, 1))}
                              disabled={activePage === 1}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                                activePage === 1
                                  ? 'bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed'
                                  : 'bg-white hover:bg-slate-50 text-slate-750 border-slate-200 cursor-pointer hover:scale-[1.01]'
                              }`}
                            >
                              Prev
                            </button>

                            <div className="hidden sm:flex items-center gap-1">
                              {Array.from({ length: totalPages }).map((_, idx) => {
                                const p = idx + 1;
                                if (totalPages > 5 && Math.abs(p - activePage) > 1 && p !== 1 && p !== totalPages) {
                                  if (p === 2 || p === totalPages - 1) {
                                    return <span key={p} className="px-1 text-slate-400">...</span>;
                                  }
                                  return null;
                                }

                                return (
                                  <button
                                    key={p}
                                    type="button"
                                    onClick={() => setFeedCurrentPage(p)}
                                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                                      activePage === p
                                        ? 'bg-blue-600 text-white shadow shadow-blue-500/15'
                                        : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 cursor-pointer'
                                    }`}
                                  >
                                    {p}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() => setFeedCurrentPage(prev => Math.min(prev + 1, totalPages))}
                              disabled={activePage === totalPages}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                                activePage === totalPages
                                  ? 'bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed'
                                  : 'bg-white hover:bg-slate-50 text-slate-750 border-slate-200 cursor-pointer hover:scale-[1.01]'
                              }`}
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Ward summary info / Badge metrics */}
                  <div className="space-y-6">
                    {/* Fast AI stats board */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-sm">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-emerald-500" />
                        Civic Health Status
                      </h4>

                      <div className="space-y-3 pt-1 text-xs">
                        <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-150">
                          <span className="text-slate-500 font-semibold">Total Reported Cases</span>
                          <span className="font-mono font-bold text-slate-800">{complaints.length}</span>
                        </div>

                        <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-150">
                          <span className="text-slate-500 font-semibold">Cases Fully Resolved</span>
                          <span className="font-mono font-bold text-emerald-600">{complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length}</span>
                        </div>

                        <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-150">
                          <span className="text-slate-500 font-semibold">Pending Operations</span>
                          <span className="font-mono font-bold text-amber-600">{complaints.filter(c => c.status !== 'resolved' && c.status !== 'closed').length}</span>
                        </div>
                      </div>
                    </div>

                    {/* Preemptive safety suggestions card */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-blue-500 animate-pulse" />
                        Next Level Reward
                      </h4>
                      <p className="text-[11px] text-slate-650 leading-normal">
                        Verify 3 reported streetlights or pothole issues in your residential district. Helping keep community records accurate awards you <strong className="text-emerald-600 font-bold">+15 points</strong> per verify action!
                      </p>
                      <button 
                        onClick={() => setActiveTab('map')}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-500 flex items-center gap-1 hover:underline transition-all"
                      >
                        Launch Interactive Map
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'report' && (
              <ReportIssue 
                user={user} 
                onComplaintCreated={(comp) => setComplaints(prev => [comp, ...prev])} 
                allComplaints={complaints}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === 'map' && (
              <InteractiveMap 
                complaints={complaints} 
                userLocation={userGps} 
                currentUserUid={user.uid}
                onVote={handleUpvote}
                onVerify={handleVerify}
              />
            )}

            {activeTab === 'analytics' && (
              <Analytics complaints={complaints} />
            )}

            {activeTab === 'rewards' && (
              <Gamification 
                user={user} 
                redeemedVouchers={redeemedVouchers.filter(v => v.userId === user.uid)} 
                onRedeemReward={handleRedeemReward} 
              />
            )}

            {activeTab === 'chatbot' && (
              <Chatbot user={user} complaints={complaints} />
            )}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        <p>© 2026 Civilians Hyperlocal Civic Portal • Powered by Gemini & Firebase • Securely Encrypted</p>
      </footer>
    </div>
  );
}
