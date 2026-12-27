import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';
import { SuccessBanner } from '../components/UIStates';
import TbcBadge from '../components/TbcBadge';

const DEMO_ACCOUNTS = [
  { label: 'მასწავლებელი', name: 'ნინო ბერიძე', email: 'nino.beridze@school.ge', password: 'Teacher123!' },
  { label: 'მოსწავლე', name: 'ლუკა კაპანაძე', email: 'luka.kapanadze@school.ge', password: 'Student123!' },
  { label: 'მშობელი', name: 'ელენე კაპანაძე', email: 'elene.kapanadze@school.ge', password: 'Parent123!' },
];

const ROLE_OPTIONS = [
  { value: 'student', label: 'მოსწავლე' },
  { value: 'parent', label: 'მშობელი' },
  { value: 'teacher', label: 'მასწავლებელი' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseCommaList = (raw) =>
  raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const AuthPage = () => {
  const { isAuthenticated, initializing, login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from && location.state.from !== '/auth' ? location.state.from : '/';

  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'student',
    className: '',
    studentCode: '',
    teachingClassesText: '',
    subjectsText: '',
  });

  if (!initializing && isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const applyDemoAccount = (account) => {
    setMode('login');
    setErrorMessage('');
    setSuccessMessage('');
    setLoginForm({ email: account.email, password: account.password });
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const email = loginForm.email.trim();
    const password = loginForm.password;

    if (!EMAIL_PATTERN.test(email)) {
      setErrorMessage('შეიყვანეთ ვალიდური ელფოსტის მისამართი.');
      return;
    }

    if (!password) {
      setErrorMessage('პაროლის შეყვანა სავალდებულოა.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login({ email, password });
      setSuccessMessage('ავტორიზაცია წარმატებით შესრულდა.');
      toast.success(`მოგესალმებით, ${res.user.fullName}`);
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'ელფოსტა ან პაროლი არასწორია.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const fullName = registerForm.fullName.trim();
    const email = registerForm.email.trim();
    const password = registerForm.password;
    const role = registerForm.role;

    if (fullName.length < 2) {
      setErrorMessage('სახელი და გვარი უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.');
      return;
    }

    if (!EMAIL_PATTERN.test(email)) {
      setErrorMessage('შეიყვანეთ ვალიდური ელფოსტის მისამართი.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს.');
      return;
    }

    const payload = { fullName, email, password, role };

    if (role === 'student') {
      const className = registerForm.className.trim();
      if (className.length < 2) {
        setErrorMessage('მოსწავლისთვის კლასის მითითება სავალდებულოა (მაგ: 9-ა).');
        return;
      }
      payload.className = className;
    } else if (role === 'parent') {
      const studentCode = registerForm.studentCode.trim().toUpperCase();
      if (!studentCode) {
        setErrorMessage('მშობლის რეგისტრაციისთვის მოსწავლის კოდი სავალდებულოა.');
        return;
      }
      payload.studentCode = studentCode;
    } else if (role === 'teacher') {
      payload.teachingClasses = parseCommaList(registerForm.teachingClassesText);
      payload.subjects = parseCommaList(registerForm.subjectsText);
    }

    setSubmitting(true);
    try {
      const res = await register(payload);
      setSuccessMessage('ანგარიში წარმატებით შეიქმნა.');
      if (res.user.role === 'student' && res.user.studentCode) {
        toast.success(`რეგისტრაცია დასრულდა. თქვენი კოდი: ${res.user.studentCode}`, 5500);
      } else {
        toast.success('რეგისტრაცია წარმატებით დასრულდა.');
      }
      navigate('/', { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'რეგისტრაცია ვერ მოხერხდა.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-12">
      {/* Left editorial column */}
      <aside className="flex flex-col justify-between bg-shell px-6 py-8 text-shell-text sm:px-10 lg:col-span-5 lg:min-h-screen lg:px-12 lg:py-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded border border-shell-muted/30 bg-accent font-mono text-xs font-semibold text-white">
              EJ
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">სასკოლო ელექტრონული ჟურნალი</p>
              <p className="mt-0.5 text-xs text-shell-muted">აკადემიური აღრიცხვის სისტემა</p>
            </div>
          </div>

          <div className="mt-10 max-w-md lg:mt-16">
            <h1 className="text-2xl font-semibold leading-snug tracking-tight text-white sm:text-[28px]">
              სკოლის ყოველდღიური ინფორმაცია ერთ ადგილას
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-shell-muted">
              მარტივი ციფრული ჟურნალი მასწავლებლის, მოსწავლისა და მშობლისთვის — ნიშნები, დასწრება,
              საშინაო დავალებები და გაკვეთილების ცხრილი ზედმეტი ნაბიჯების გარეშე.
            </p>

            <dl className="mt-8 space-y-4 border-t border-shell-line pt-6 text-sm">
              <div className="flex items-baseline justify-between gap-4 border-b border-shell-line/70 pb-3">
                <dt className="font-medium text-white">მასწავლებელი</dt>
                <dd className="text-right text-xs text-shell-muted">სწრაფი ნიშნები, დასწრება და დავალებები</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-shell-line/70 pb-3">
                <dt className="font-medium text-white">მოსწავლე</dt>
                <dd className="text-right text-xs text-shell-muted">ცხრილი, დავალებები და შეფასებები</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-medium text-white">მშობელი</dt>
                <dd className="text-right text-xs text-shell-muted">დროული სურათი შვილის სწავლაზე</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-10 max-w-xs lg:mt-0">
          <TbcBadge variant="dark" />
          <p className="mt-3 text-[11px] text-shell-muted">
            მონაცემები დაცულია როლებზე დაფუძნებული წვდომით. თითოეული მომხმარებელი ხედავს მხოლოდ მის
            უფლებამოსილებაში შემავალ ჩანაწერებს.
          </p>
        </div>
      </aside>

      {/* Right authentication panel */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:py-12">
        <div className="w-full max-w-md">
          <div className="rounded-md border border-line bg-surface p-6 sm:p-8">
            {/* Mode switch */}
            <div className="grid grid-cols-2 rounded-md border border-line bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded px-3 py-2 text-sm font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(22,35,30,0.08)]'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                შესვლა
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded px-3 py-2 text-sm font-medium transition-colors ${
                  mode === 'register'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(22,35,30,0.08)]'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                რეგისტრაცია
              </button>
            </div>

            <div className="mt-6">
              <h2 className="text-lg font-semibold text-ink">
                {mode === 'login' ? 'სისტემაში შესვლა' : 'ახალი ანგარიშის შექმნა'}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {mode === 'login'
                  ? 'შეიყვანეთ ელფოსტა და პაროლი ჟურნალზე წვდომისთვის.'
                  : 'აირჩიეთ თქვენი როლი და შეავსეთ საჭირო ველები.'}
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-md border border-absent/30 bg-absent-tint px-3.5 py-2.5 text-sm text-absent"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mt-5">
                <SuccessBanner message={successMessage} />
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-ink">
                    ელფოსტა
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="name@school.ge"
                    className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-ink">
                    პაროლი
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="შეიყვანეთ პაროლი"
                      className="w-full rounded-md border border-line bg-surface py-2.5 pr-10 pl-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-subtle hover:text-ink"
                      aria-label={showPassword ? 'პაროლის დამალვა' : 'პაროლის ჩვენება'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                      შესვლა...
                    </>
                  ) : (
                    <>
                      შესვლა
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-ink">როლი</span>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLE_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setRegisterForm((prev) => ({ ...prev, role: option.value }))}
                        className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                          registerForm.role === option.value
                            ? 'border-accent bg-accent-tint text-accent'
                            : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-name" className="mb-1.5 block text-xs font-medium text-ink">
                    სახელი და გვარი
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={registerForm.fullName}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    placeholder="მაგ: გიორგი გელაშვილი"
                    className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-ink">
                    ელფოსტა
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="name@school.ge"
                    className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                  />
                </div>

                <div>
                  <label htmlFor="reg-password" className="mb-1.5 block text-xs font-medium text-ink">
                    პაროლი (მინიმუმ 6 სიმბოლო)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="შექმენით პაროლი"
                    className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                  />
                </div>

                {registerForm.role === 'student' && (
                  <div>
                    <label htmlFor="reg-class" className="mb-1.5 block text-xs font-medium text-ink">
                      კლასი
                    </label>
                    <input
                      id="reg-class"
                      type="text"
                      value={registerForm.className}
                      onChange={(e) => setRegisterForm((prev) => ({ ...prev, className: e.target.value }))}
                      placeholder="მაგ: 9-ა"
                      className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                    />
                  </div>
                )}

                {registerForm.role === 'parent' && (
                  <div>
                    <label htmlFor="reg-code" className="mb-1.5 block text-xs font-medium text-ink">
                      მოსწავლის კოდი
                    </label>
                    <input
                      id="reg-code"
                      type="text"
                      value={registerForm.studentCode}
                      onChange={(e) => setRegisterForm((prev) => ({ ...prev, studentCode: e.target.value }))}
                      placeholder="მაგ: ST-101"
                      className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 font-mono text-sm uppercase text-ink placeholder:font-sans placeholder:normal-case placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                    />
                    <p className="mt-1 text-[11px] text-ink-subtle">
                      სატესტო კოდი: ST-101 (ლუკა კაპანაძე) ან ST-102 (მარიამ ლომიძე).
                    </p>
                  </div>
                )}

                {registerForm.role === 'teacher' && (
                  <>
                    <div>
                      <label htmlFor="reg-classes" className="mb-1.5 block text-xs font-medium text-ink">
                        კლასები (მძიმით გამოყოფილი, არასავალდებულო)
                      </label>
                      <input
                        id="reg-classes"
                        type="text"
                        value={registerForm.teachingClassesText}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({ ...prev, teachingClassesText: e.target.value }))
                        }
                        placeholder="მაგ: 9-ა, 9-ბ"
                        className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-subjects" className="mb-1.5 block text-xs font-medium text-ink">
                        საგნები (მძიმით გამოყოფილი, არასავალდებულო)
                      </label>
                      <input
                        id="reg-subjects"
                        type="text"
                        value={registerForm.subjectsText}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({ ...prev, subjectsText: e.target.value }))
                        }
                        placeholder="მაგ: მათემატიკა, ფიზიკა"
                        className="w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                      რეგისტრაცია...
                    </>
                  ) : (
                    <>
                      ანგარიშის შექმნა
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Demo credentials */}
          {mode === 'login' && (
            <div className="mt-4 rounded-md border border-line bg-surface p-4">
              <p className="text-[11px] font-medium tracking-wide text-ink-muted">
                სატესტო ანგარიშები (სწრაფი შევსება)
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => applyDemoAccount(account)}
                    className="rounded border border-line bg-canvas/70 px-2.5 py-2 text-left transition-colors hover:border-accent/40 hover:bg-accent-tint/50"
                  >
                    <p className="text-xs font-medium text-ink">{account.label}</p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">{account.name}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AuthPage;