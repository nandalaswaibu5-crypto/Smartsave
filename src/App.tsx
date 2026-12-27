import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeftRight,
  History,
  HandCoins,
  LayoutDashboard,
  Loader2,
  LogOut,
  Phone,
  Shield,
  Plus,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  APP_NAME,
  CUSTOMER_CARE_NUMBER,
  MAX_MEMBERS,
  formatMemberCode,
  formatUGX,
} from './lib/constants';
import { generateSalt, hashPin, verifyPin } from './lib/crypto';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './lib/firebase';
import type {
  ActiveTab,
  GroupMeta,
  LoanRequest,
  LoanStatus,
  MemberPrivateSecurity,
  MemberProfile,
  TransactionRecord,
  TransactionType,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { RegistrationForm } from './components/RegistrationForm';
import { PinConfirmModal } from './components/PinConfirmModal';
import { ToastNotice, type ToastMessage } from './components/ToastNotice';
import { OverviewView } from './components/OverviewView';
import { TransactView } from './components/TransactView';
import { LoansView } from './components/LoansView';
import { HistoryView } from './components/HistoryView';
import { AdminView } from './components/AdminView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

function toMillis(value: unknown): number {
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

type PendingAction =
  | {
      kind: 'deposit';
      amount: number;
      charge: number;
      netAmount: number;
      reference: string;
    }
  | {
      kind: 'withdrawal';
      amount: number;
      charge: number;
      netAmount: number;
      reference: string;
    }
  | {
      kind: 'loan';
      requestedAmount: number;
      repayTerm: string;
      message: string;
    };

function SmartSaveApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [privateSecurity, setPrivateSecurity] = useState<MemberPrivateSecurity | null>(null);
  const [groupMeta, setGroupMeta] = useState<GroupMeta | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [myTransactions, setMyTransactions] = useState<TransactionRecord[]>([]);
  const [myLoans, setMyLoans] = useState<LoanRequest[]>([]);

  const [allMembers, setAllMembers] = useState<MemberProfile[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionRecord[]>([]);
  const [allLoans, setAllLoans] = useState<LoanRequest[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [transactMode, setTransactMode] = useState<TransactionType>('deposit');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [notice, setNotice] = useState<ToastMessage | null>(null);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() || isAdminDoc;
  }, [user, isAdminDoc]);

  const showNotice = useCallback((tone: 'success' | 'error', text: string) => {
    setNotice({ id: Date.now(), tone, text });
  }, []);

  // Run connectivity check once on boot
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setPrivateSecurity(null);
        setGroupMeta(null);
        setIsAdminDoc(false);
        setMyTransactions([]);
        setMyLoans([]);
        setAllMembers([]);
        setAllTransactions([]);
        setAllLoans([]);
        setActiveTab('overview');
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  // Load user profile, security doc, admin doc, and group meta once auth is ready
  useEffect(() => {
    if (!authReady || !uid) return;
    setProfileLoading(true);

    const checkAdmin = async () => {
      try {
        const snap = await getDoc(doc(db, 'admins', uid));
        setIsAdminDoc(snap.exists());
      } catch {
        setIsAdminDoc(false);
      }
    };
    void checkAdmin();

    const unsubMeta = onSnapshot(
      doc(db, 'meta', 'group'),
      (snap) => {
        if (snap.exists()) {
          setGroupMeta(snap.data() as GroupMeta);
        } else {
          setGroupMeta({ memberCount: 0, maxMembers: MAX_MEMBERS, totalPool: 0 });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'meta/group');
      }
    );

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as MemberProfile);
        } else {
          setProfile(null);
        }
        setProfileLoading(false);
      },
      (err) => {
        setProfileLoading(false);
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubSec = onSnapshot(
      doc(db, 'users', uid, 'private', 'security'),
      (snap) => {
        if (snap.exists()) {
          setPrivateSecurity(snap.data() as MemberPrivateSecurity);
        } else {
          setPrivateSecurity(null);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/private/security`);
      }
    );

    return () => {
      unsubMeta();
      unsubProfile();
      unsubSec();
    };
  }, [authReady, uid]);

  // Member's own transactions and loans
  useEffect(() => {
    if (!authReady || !uid || !profile) return;

    const txQuery = query(
      collection(db, 'transactions'),
      where('userId', '==', uid),
      limit(100)
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TransactionRecord, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setMyTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const loanQuery = query(collection(db, 'loans'), where('userId', '==', uid), limit(50));
    const unsubLoans = onSnapshot(
      loanQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LoanRequest, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setMyLoans(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'loans')
    );

    return () => {
      unsubTx();
      unsubLoans();
    };
  }, [authReady, uid, profile?.uid]);

  // Admin-only live collections
  useEffect(() => {
    if (!authReady || !uid || !profile || !isAdmin) return;

    const unsubMembers = onSnapshot(
      query(collection(db, 'users'), limit(500)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as MemberProfile);
        list.sort((a, b) => a.memberCode.localeCompare(b.memberCode));
        setAllMembers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubAllTx = onSnapshot(
      query(collection(db, 'transactions'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TransactionRecord, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setAllTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const unsubAllLoans = onSnapshot(
      query(collection(db, 'loans'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LoanRequest, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setAllLoans(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'loans')
    );

    return () => {
      unsubMembers();
      unsubAllTx();
      unsubAllLoans();
    };
  }, [authReady, uid, profile?.uid, isAdmin]);

  const handleSignIn = async (rememberMe: boolean) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Sign in failed. Please allow popups and try again.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleRegister = async (data: {
    fullName: string;
    age: number;
    phone: string;
    pin: string;
  }) => {
    if (!user) return;
    const userId = user.uid;
    const pinSalt = generateSalt(16);
    const pinHash = await hashPin(data.pin, pinSalt);

    try {
      const metaRef = doc(db, 'meta', 'group');
      const metaSnap = await getDoc(metaRef);
      const existingCount = metaSnap.exists()
        ? Number((metaSnap.data() as GroupMeta).memberCount || 0)
        : 0;

      if (existingCount >= MAX_MEMBERS) {
        throw new Error(`Max ${MAX_MEMBERS} members reached.`);
      }

      const memberCode = formatMemberCode(existingCount);
      const batch = writeBatch(db);

      if (metaSnap.exists()) {
        batch.update(metaRef, {
          memberCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(metaRef, {
          memberCount: 1,
          maxMembers: MAX_MEMBERS,
          totalPool: 0,
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(doc(db, 'users', userId), {
        uid: userId,
        memberCode,
        fullName: data.fullName,
        age: data.age,
        balance: 0,
        totalDeposited: 0,
        totalWithdrawn: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'users', userId, 'private', 'security'), {
        uid: userId,
        phone: data.phone,
        pinHash,
        pinSalt,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      showNotice(
        'success',
        `Welcome to ${APP_NAME}, ${data.fullName}! Your Member ID is ${memberCode}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
    }
  };

  const handleConfirmPendingAction = async (pin: string): Promise<boolean> => {
    if (!pendingAction || !user || !profile || !privateSecurity) return false;
    const ok = await verifyPin(pin, privateSecurity.pinSalt, privateSecurity.pinHash);
    if (!ok) return false;

    const action = pendingAction;
    try {
      if (action.kind === 'deposit' || action.kind === 'withdrawal') {
        const txRef = doc(collection(db, 'transactions'));
        const batch = writeBatch(db);
        batch.set(txRef, {
          userId: user.uid,
          memberCode: profile.memberCode,
          memberName: profile.fullName,
          type: action.kind,
          amount: action.amount,
          charge: action.charge,
          netAmount: action.netAmount,
          reference: action.reference,
          status: 'pending',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        if (action.kind === 'deposit') {
          showNotice(
            'success',
            `Deposit claim submitted! ${formatUGX(action.netAmount)} net (Charge ${formatUGX(
              action.charge
            )}) is now awaiting admin verification.`
          );
        } else {
          showNotice(
            'success',
            `Withdrawal request for ${formatUGX(
              action.amount
            )} submitted. Estimated MoMo tax: ${formatUGX(action.charge)}.`
          );
        }
        setActiveTab('history');
      } else {
        const loanRef = doc(collection(db, 'loans'));
        const batch = writeBatch(db);
        batch.set(loanRef, {
          userId: user.uid,
          memberCode: profile.memberCode,
          memberName: profile.fullName,
          requestedAmount: action.requestedAmount,
          repayTerm: action.repayTerm,
          message: action.message,
          status: 'pending',
          adminReply: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showNotice(
          'success',
          'Loan request sent privately to Admin. You will see the response here.'
        );
      }
      setPendingAction(null);
      return true;
    } catch (err) {
      setPendingAction(null);
      handleFirestoreError(
        err,
        OperationType.CREATE,
        action.kind === 'loan' ? 'loans' : 'transactions'
      );
    }
  };

  const handleApproveTransaction = async (tx: TransactionRecord, note: string) => {
    try {
      await runTransaction(db, async (transaction) => {
        const txRef = doc(db, 'transactions', tx.id);
        const userRef = doc(db, 'users', tx.userId);
        const metaRef = doc(db, 'meta', 'group');

        const [txSnap, userSnap, metaSnap] = await Promise.all([
          transaction.get(txRef),
          transaction.get(userRef),
          transaction.get(metaRef),
        ]);

        if (!txSnap.exists() || txSnap.data().status !== 'pending') {
          throw new Error('This transaction has already been processed.');
        }
        if (!userSnap.exists()) {
          throw new Error('Member profile not found.');
        }

        const memberData = userSnap.data() as MemberProfile;
        const currentPool = metaSnap.exists()
          ? Number((metaSnap.data() as GroupMeta).totalPool || 0)
          : 0;

        if (tx.type === 'deposit') {
          transaction.update(userRef, {
            balance: memberData.balance + tx.netAmount,
            totalDeposited: memberData.totalDeposited + tx.netAmount,
            updatedAt: serverTimestamp(),
          });
          if (metaSnap.exists()) {
            transaction.update(metaRef, {
              totalPool: currentPool + tx.netAmount,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          if (memberData.balance < tx.amount) {
            throw new Error(
              `Insufficient balance (${formatUGX(memberData.balance)}) to approve ${formatUGX(
                tx.amount
              )}.`
            );
          }
          transaction.update(userRef, {
            balance: memberData.balance - tx.amount,
            totalWithdrawn: memberData.totalWithdrawn + tx.amount,
            updatedAt: serverTimestamp(),
          });
          if (metaSnap.exists()) {
            transaction.update(metaRef, {
              totalPool: Math.max(0, currentPool - tx.amount),
              updatedAt: serverTimestamp(),
            });
          }
        }

        transaction.update(txRef, {
          status: 'completed',
          adminNote: note,
          updatedAt: serverTimestamp(),
        });
      });

      showNotice(
        'success',
        tx.type === 'deposit'
          ? `Approved deposit for ${tx.memberName}. Credited ${formatUGX(tx.netAmount)}.`
          : `Approved withdrawal for ${tx.memberName}. Deducted ${formatUGX(tx.amount)}.`
      );
    } catch (err) {
      if (err instanceof Error && (err.message.includes('Insufficient') || err.message.includes('already been processed'))) {
        showNotice('error', err.message);
        return;
      }
      handleFirestoreError(err, OperationType.UPDATE, `transactions/${tx.id}`);
    }
  };

  const handleRejectTransaction = async (tx: TransactionRecord, note: string) => {
    try {
      await updateDoc(doc(db, 'transactions', tx.id), {
        status: 'rejected',
        adminNote: note || 'Rejected during verification',
        updatedAt: serverTimestamp(),
      });
      showNotice('success', `Marked transaction for ${tx.memberName} as rejected.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `transactions/${tx.id}`);
    }
  };

  const handleUpdateLoan = async (loan: LoanRequest, status: LoanStatus, reply: string) => {
    try {
      await updateDoc(doc(db, 'loans', loan.id), {
        status,
        adminReply: reply,
        updatedAt: serverTimestamp(),
      });
      showNotice('success', `Updated loan request from ${loan.memberName} to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `loans/${loan.id}`);
    }
  };

  const handleNavigate = (tab: ActiveTab, mode?: TransactionType) => {
    if (mode) setTransactMode(mode);
    setActiveTab(tab);
  };

  // Boot loading state
  if (!authReady || (user && profileLoading)) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#EA580C] text-white font-display font-bold text-xl flex items-center justify-center">
            S
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin text-[#0B5ED7]" />
            Loading {APP_NAME}...
          </div>
        </div>
      </div>
    );
  }

  // Unauthenticated Welcome / Login
  if (!user) {
    return <AuthScreen onSignIn={handleSignIn} loading={authLoading} error={authError} />;
  }

  // Authenticated but profile not registered yet
  if (!profile) {
    return (
      <RegistrationForm
        defaultName={user.displayName || ''}
        email={user.email || ''}
        currentMemberCount={groupMeta?.memberCount ?? 0}
        onComplete={handleRegister}
        onSignOut={handleSignOut}
      />
    );
  }

  const adminPendingTxCount = allTransactions.filter((t) => t.status === 'pending').length;
  const adminPendingLoanCount = allLoans.filter((l) => l.status === 'pending').length;

  const navItems: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'transact', label: 'Transact', icon: ArrowLeftRight },
    { id: 'loans', label: 'Loans', icon: HandCoins },
    { id: 'history', label: 'History', icon: History },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin', icon: Shield }] : []),
  ];

  const pageTitles: Record<ActiveTab, string> = {
    overview: 'Overview',
    transact: 'Deposit & Withdraw',
    loans: 'Loan Requests',
    history: 'Transaction History',
    admin: 'Admin Console',
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-full bg-[#EA580C] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
            S
          </div>
          <span className="font-display font-bold text-base tracking-tight text-[#0B5ED7] whitespace-nowrap">
            {APP_NAME}
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B5ED7]/10 text-[#0B5ED7] font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'admin' && adminPendingTxCount + adminPendingLoanCount > 0 && (
                  <span className="font-mono tabular-nums text-xs text-amber-800 font-semibold">
                    {adminPendingTxCount + adminPendingLoanCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <PWAInstallButton variant="sidebar" />
          <a
            href={`tel:${CUSTOMER_CARE_NUMBER}`}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5" />
            Customer Care · {CUSTOMER_CARE_NUMBER}
          </a>

          <div className="pt-2 px-1 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {profile.fullName}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500">
                {profile.memberCode}
                {isAdmin ? ' · Admin' : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Logout"
              aria-label="Logout"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (compact single row) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-full bg-[#EA580C] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
              S
            </div>
            <h1 className="font-display font-bold text-base lg:text-lg text-slate-900 truncate">
              {pageTitles[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden">
              <PWAInstallButton variant="header" />
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('transact', 'deposit')}
              className="min-h-[38px] lg:min-h-[40px] px-3.5 lg:px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              New Deposit
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Logout"
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-10">
          <ToastNotice notice={notice} onDismiss={() => setNotice(null)} />

          {activeTab === 'overview' && (
            <OverviewView
              profile={profile}
              groupMeta={groupMeta}
              transactions={myTransactions}
              loans={myLoans}
              isAdmin={isAdmin}
              adminPendingTxCount={adminPendingTxCount}
              adminPendingLoanCount={adminPendingLoanCount}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'transact' && (
            <TransactView
              profile={profile}
              transactions={myTransactions}
              initialMode={transactMode}
              onRequestDeposit={(payload) =>
                setPendingAction({ kind: 'deposit', ...payload })
              }
              onRequestWithdrawal={(payload) =>
                setPendingAction({ kind: 'withdrawal', ...payload })
              }
            />
          )}

          {activeTab === 'loans' && (
            <LoansView
              loans={myLoans}
              onSubmitLoan={(payload) => setPendingAction({ kind: 'loan', ...payload })}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              transactions={myTransactions}
              onStartDeposit={() => handleNavigate('transact', 'deposit')}
            />
          )}

          {activeTab === 'admin' && isAdmin && (
            <AdminView
              groupMeta={groupMeta}
              members={allMembers}
              allTransactions={allTransactions}
              allLoans={allLoans}
              onApproveTransaction={handleApproveTransaction}
              onRejectTransaction={handleRejectTransaction}
              onUpdateLoan={handleUpdateLoan}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Customer Care Action */}
      <a
        href={`tel:${CUSTOMER_CARE_NUMBER}`}
        aria-label="Call Customer Care"
        className="lg:hidden fixed right-4 bottom-20 z-30 w-12 h-12 rounded-full bg-[#15803D] hover:bg-[#166534] text-white shadow-lg flex items-center justify-center transition-transform active:scale-95"
      >
        <Phone className="w-5 h-5" />
      </a>

      {/* Mobile Fixed Bottom Navigation (h-16 + h-14 header stays under 15% cap) */}
      <nav
        aria-label="Main navigation"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-xs border-t border-slate-200 grid ${
          isAdmin ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#0B5ED7] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* PIN Verification Modal */}
      <PinConfirmModal
        open={pendingAction !== null}
        title={
          pendingAction?.kind === 'deposit'
            ? 'Confirm Deposit Claim'
            : pendingAction?.kind === 'withdrawal'
            ? 'Confirm Withdrawal Request'
            : 'Confirm Loan Request'
        }
        description={
          pendingAction?.kind === 'deposit'
            ? `Enter your 6-digit PIN to submit a deposit claim of ${formatUGX(
                pendingAction.amount
              )} (net ${formatUGX(pendingAction.netAmount)} after ${formatUGX(
                pendingAction.charge
              )} charge).`
            : pendingAction?.kind === 'withdrawal'
            ? `Enter your 6-digit PIN to request a withdrawal of ${formatUGX(
                pendingAction.amount
              )} (MoMo tax ${formatUGX(pendingAction.charge)}).`
            : pendingAction?.kind === 'loan'
            ? `Enter your 6-digit PIN to send a private loan request of ${formatUGX(
                pendingAction.requestedAmount
              )} to the Admin.`
            : ''
        }
        confirmLabel="Confirm"
        onVerify={handleConfirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SmartSaveApp />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
