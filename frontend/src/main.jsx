import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Banknote,
  BarChart3,
  Bell,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Eye,
  EyeOff,
  Mail,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  Scissors,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Store,
  Tag,
  Trash2,
  Upload,
  UserCog,
  UserRound,
  Users,
  X,
  Wallet,
  LogOut,
  FileCheck2,
  UserPlus,
  WalletCards,
} from 'lucide-react';
import barberproLoginHero from './assets/barberpro-login-hero.png';
import barberproRegisterHero from './assets/barberpro-register-hero.png';
import { findLegalDocument, legalDocumentVersion, legalDocuments, legalDocumentVersions } from './legalDocuments.js';
import './styles.css';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
});
let activeBarbershopId = null;
let activeSessionToken = null;

api.interceptors.request.use((config) => {
  if (activeSessionToken) {
    config.headers = {
      ...(config.headers || {}),
      Authorization: 'Bearer ' + activeSessionToken,
    };
  }

  if (!activeBarbershopId) {
    return config;
  }

  if ((config.method || 'get').toLowerCase() === 'get') {
    config.params = {
      ...(config.params || {}),
      barbershopId: activeBarbershopId,
    };
    return config;
  }

  if (config.data && typeof config.data === 'object' && !Array.isArray(config.data)) {
    config.data = {
      ...config.data,
      barbershopId: config.data.barbershopId || activeBarbershopId,
    };
  }

  return config;
});

const savedSessionKey = 'solution-barber-session';
const temporarySessionKey = 'solution-barber-tab-session';
const appVersionKey = 'barberpro-app-version';
const appVersion = 'apps-barberpro-2026-08-03';
const publicBookingDefaultAccentColor = '#2563eb';

const barberProBasePath = '/apps/barberpro';

function normalizeAppPath(pathname = window.location.pathname) {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (cleanPath === barberProBasePath) return '/';
  if (cleanPath.startsWith(`${barberProBasePath}/`)) {
    return cleanPath.slice(barberProBasePath.length) || '/';
  }
  return cleanPath || '/';
}

function barberProPath(path = '/') {
  const nextPath = String(path || '/');
  if (nextPath === '/') return `${barberProBasePath}/`;
  return `${barberProBasePath}${nextPath.startsWith('/') ? nextPath : `/${nextPath}`}`;
}

function barberProUrl(path = '/') {
  return `${window.location.origin}${barberProPath(path)}`;
}

const paymentLabels = {
  cash: 'Dinheiro',
  pix: 'Pix',
  credit_card: 'Credito',
  debit_card: 'Debito',
};
const paymentMethodOptions = [
  { value: 'pix', title: 'Pix', description: 'Pagamento instantâneo', icon: 'wallet' },
  { value: 'cash', title: 'Dinheiro', description: 'Pagamento em espécie', icon: 'cash' },
  { value: 'credit_card', title: 'Crédito', description: 'Cartão de crédito', icon: 'card' },
  { value: 'debit_card', title: 'Débito', description: 'Cartão de débito', icon: 'card' },
];

const defaultPaymentSettings = {
  pix: { enabled: true, feePercent: 0 },
  cash: { enabled: true, feePercent: 0 },
  credit_card: { enabled: true, feePercent: 3 },
  debit_card: { enabled: true, feePercent: 2 },
};

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('BarberPro render error', error);
  }

  resetApp() {
    try {
      localStorage.removeItem(savedSessionKey);
      sessionStorage.removeItem(temporarySessionKey);
      localStorage.setItem(appVersionKey, appVersion);
    } catch {
      // Ignora falhas de armazenamento local.
    }
    window.location.replace(barberProPath('/'));
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="app-error-fallback">
        <section>
          <BarberProLogoMark />
          <h1>Nao foi possivel abrir o BarberPro</h1>
          <p>Encontramos dados antigos do app no navegador. Clique no botao abaixo para limpar a sessao local e abrir o login novamente.</p>
          <button type="button" onClick={() => this.resetApp()}>
            Recarregar app
          </button>
        </section>
      </main>
    );
  }
}
function App() {
  const appPath = normalizeAppPath(window.location.pathname);
  const publicBookingMatch = appPath.match(/^\/agendar\/([^/]+)/);
  const publicLegalMatch = appPath.match(/^\/legal\/([^/]+)/);
  const [session, setSession] = useState(() => loadSavedSession());
  const [masterSession, setMasterSession] = useState(null);

  function handleAuthenticated(data, remember) {
    activeSessionToken = data.token || null;
    const nextSession = {
      token: data.token,
      user: data.user,
      refreshToken: data.refreshToken,
    };
    setSession(nextSession);
    saveSession(nextSession, remember);
  }

  function handleLogout() {
    activeSessionToken = null;
    activeBarbershopId = null;
    localStorage.removeItem(savedSessionKey);
    sessionStorage.removeItem(temporarySessionKey);
    setMasterSession(null);
    setSession(null);
  }

  async function handleOpenMaster(barbershop) {
    if (!session?.user || session.user.role !== 'admin' || !barbershop?.id) return;

    await api.post('/admin/barbershops/' + barbershop.id + '/master-access');
    setMasterSession({
      token: session.token,
      user: {
        ...session.user,
        barbershopId: barbershop.id,
        masterMode: true,
        masterBarbershopName: barbershop.name,
      },
    });
  }

  activeSessionToken = masterSession?.token || session?.token || null;
  activeBarbershopId = masterSession?.user?.barbershopId || (session?.user?.role !== 'admin' ? session?.user?.barbershopId || null : null);

  useEffect(() => {
    if (session?.user && session.user.role !== 'admin' && !session.user.barbershopId) {
      activeSessionToken = null;
      activeBarbershopId = null;
      localStorage.removeItem(savedSessionKey);
      sessionStorage.removeItem(temporarySessionKey);
      setSession(null);
    }
  }, [session]);
  useEffect(() => {
    if (!session?.refreshToken) return undefined;

    let cancelled = false;

    async function refreshOpenSession() {
      try {
        const response = await api.post('/auth/refresh', { refreshToken: session.refreshToken });
        if (cancelled || response.data?.error || !response.data?.token) return;

        const nextSession = {
          token: response.data.token,
          refreshToken: response.data.refreshToken || session.refreshToken,
          user: response.data.user || session.user,
        };

        activeSessionToken = nextSession.token;
        setSession(nextSession);
        setMasterSession((current) => (current ? { ...current, token: nextSession.token } : current));
        saveSession(nextSession, Boolean(localStorage.getItem(savedSessionKey)));
      } catch {
        // Mantem o app aberto; a proxima tentativa renova novamente.
      }
    }

    const interval = window.setInterval(refreshOpenSession, 30 * 60 * 1000);
    window.addEventListener('focus', refreshOpenSession);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshOpenSession);
    };
  }, [session?.refreshToken]);


  if (window.location.pathname === '/') {
    window.history.replaceState(null, '', barberProPath('/') + window.location.search + window.location.hash);
  }

  if (window.location.pathname.match(/^\/(agendar|legal)\//)) {
    window.location.replace(barberProPath(window.location.pathname) + window.location.search + window.location.hash);
    return null;
  }

  if (publicBookingMatch) {
    return <PublicBookingPage slug={decodeURIComponent(publicBookingMatch[1])} />;
  }

  if (publicLegalMatch) {
    const legalRouteMap = { contrato: 'contract', termos: 'terms', privacidade: 'privacy', cookies: 'cookies' };
    const documentId = legalRouteMap[decodeURIComponent(publicLegalMatch[1])] || decodeURIComponent(publicLegalMatch[1]);
    return <PublicLegalPage documentId={documentId} />;
  }

  if (!session?.user) {
    return <AuthGateway onAuthenticated={handleAuthenticated} />;
  }

  if (masterSession?.user) {
    return (
      <Workspace
        session={masterSession}
        onLogout={handleLogout}
        onExitMaster={() => {
          activeBarbershopId = null;
          setMasterSession(null);
        }}
      />
    );
  }

  if (session.user.role === 'admin') {
    return <AdminWorkspace onLogout={handleLogout} onOpenMaster={handleOpenMaster} />;
  }

  return <Workspace session={session} onLogout={handleLogout} />;
}

function PublicBookingPage({ slug }) {
  const [page, setPage] = useState(null);
  const [selectedProfessionalId, setSelectedProfessionalId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedDate, setSelectedDate] = useState(today());
  const [selectedTime, setSelectedTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPublicPlans, setShowPublicPlans] = useState(false);
  const railDragRef = useRef({ active: false, startX: 0, startLeft: 0, moved: false });
  const ignoreRailClickRef = useRef(false);

  function handleRailPointerDown(event) {
    if (event.pointerType && event.pointerType !== 'mouse') {
      railDragRef.current = { active: false, startX: 0, startLeft: 0, moved: false };
      ignoreRailClickRef.current = false;
      return;
    }

    const rail = event.currentTarget;
    ignoreRailClickRef.current = false;
    railDragRef.current = {
      active: true,
      startX: event.clientX,
      startLeft: rail.scrollLeft,
      moved: false,
    };
    rail.classList.add('dragging');
  }

  function handleRailPointerMove(event) {
    const drag = railDragRef.current;

    if (!drag.active) {
      return;
    }

    const delta = event.clientX - drag.startX;

    if (Math.abs(delta) > 4) {
      drag.moved = true;
      ignoreRailClickRef.current = true;
      event.currentTarget.scrollLeft = drag.startLeft - delta;
      event.preventDefault();
    }
  }

  function handleRailPointerEnd(event) {
    const drag = railDragRef.current;
    event.currentTarget.classList.remove('dragging');

    railDragRef.current = { active: false, startX: 0, startLeft: 0, moved: false };

    if (drag.moved) {
      window.setTimeout(() => {
        ignoreRailClickRef.current = false;
      }, 80);
      return;
    }

    ignoreRailClickRef.current = false;
  }

  function handleRailClickCapture(event) {
    if (ignoreRailClickRef.current) {
      ignoreRailClickRef.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  async function loadPublicPage(refresh = false) {
    if (!refresh) {
      setLoading(true);
      setError('');
    }

    try {
      const response = await api.get(`/public/barbershops/${slug}`, {
        params: { availability: Date.now() },
      });
      if (response.data.error) {
        if (!refresh) setError(response.data.error);
        return;
      }

      setPage(response.data);
      if (!refresh) {
        setSelectedProfessionalId(response.data.professionals[0]?.id || '');
        setSelectedServiceId(response.data.services[0]?.id || '');
      }
    } catch {
      if (!refresh) setError('Nao foi possivel carregar a pagina de agendamento.');
    } finally {
      if (!refresh) setLoading(false);
    }
  }

  useEffect(() => {
    activeBarbershopId = null;
    loadPublicPage();
    const refreshAvailability = () => { void loadPublicPage(true); };
    window.addEventListener('focus', refreshAvailability);
    window.addEventListener('pageshow', refreshAvailability);
    return () => {
      window.removeEventListener('focus', refreshAvailability);
      window.removeEventListener('pageshow', refreshAvailability);
    };
  }, [slug]);

  const barbershop = page?.barbershop;
  const professionals = page?.professionals || [];
  const services = page?.services || [];
  const schedules = page?.schedules || [];
  const selectedProfessional = professionals.find((item) => item.id === selectedProfessionalId);
  const selectedService = services.find((item) => item.id === selectedServiceId);
  const bookingLogoUrl = barbershop?.bookingLogoUrl || barbershop?.logoUrl || '';
  const bookingMobileLogoUrl = barbershop?.bookingMobileLogoUrl || '';
  const bookingProfileLogoUrl = barbershop?.bookingProfileLogoUrl || '';
  const bookingDisplayName = barbershop?.bookingDisplayName || barbershop?.name || 'Barbearia';
  const bookingSlogan = barbershop?.bookingSlogan || 'Agende seu horário em poucos segundos';
  const bookingPlans = Array.isArray(barbershop?.bookingPlans) ? barbershop.bookingPlans.filter((plan) => plan?.title) : [];
  const bookingAccentColor = normalizeHexColor(barbershop?.bookingAccentColor, publicBookingDefaultAccentColor);
  const bookingConfirmationMode = barbershop?.bookingConfirmationMode === 'automatic' ? 'automatic' : 'manual';
  const automaticConfirmation = bookingConfirmationMode === 'automatic';
  const currentDateKey = today();
  const currentTime = new Date();
  const currentTimeMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
  const selectedDateIsPast = selectedDate < currentDateKey;
  const selectedDateIsToday = selectedDate === currentDateKey;
  const weekDays = scheduleWeekDays(selectedDate);
  const dateLabel = formatLongDate(new Date(`${selectedDate}T12:00:00`));
  const selectedDayHours = getBusinessHoursForDate(barbershop, selectedDate);
  const selectedDateIsClosed = !selectedDayHours.enabled && !hasExtraHoursForDate(barbershop, selectedDate);
  const slots = useMemo(() => businessSlots(barbershop, selectedDate), [barbershop, selectedDate]);
  const occupiedTimes = new Set(
    schedules
      .filter((item) => item.professionalId === selectedProfessionalId)
      .map((item) => scheduleDateTimeKey(item.startsAt)),
  );
  const availableSlots = slots.filter((slot) => {
    if (selectedDateIsPast) return false;
    if (selectedDateIsToday && timeToMinutes(slot) <= currentTimeMinutes) return false;
    const startsAt = `${selectedDate}T${slot}`;
    return !occupiedTimes.has(startsAt) && !getBlockedIntervalForSlot(`${startsAt}:00`, barbershop);
  });

  function changeDate(offset) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + offset);
    const nextDate = toInputDate(date);
    if (nextDate < today()) return;
    setSelectedDate(nextDate);
    setSelectedTime('');
    setResult(null);
  }

  async function submitBooking(event) {
    event?.preventDefault?.();
    setError('');
    setResult(null);

    if (!selectedProfessionalId || !selectedServiceId || !selectedDate || !selectedTime) {
      setError('Escolha profissional, servico, data e horário.');
      return;
    }

    const whatsappPhone = normalizeWhatsAppPhone(clientContact);

    if (!clientName.trim() || !clientContact.trim()) {
      setError('Informe seu nome e WhatsApp.');
      return;
    }

    if (!whatsappPhone) {
      setError('Informe um WhatsApp válido com DDD. Exemplo: (51) 99999-9999.');
      return;
    }

    setSaving(true);
    try {
      const response = await api.post(`/public/barbershops/${slug}/schedules`, {
        professionalId: selectedProfessionalId,
        serviceId: selectedServiceId,
        startsAt: `${selectedDate}T${selectedTime}`,
        clientName: clientName.trim(),
        clientContact: whatsappPhone,
      });

      if (response.data.error) {
        setError(response.data.error);
        return;
      }

      setResult(response.data);
      setPage((current) => current ? {
        ...current,
        schedules: [
          ...(current.schedules || []).filter((item) => item.id !== response.data.schedule?.id),
          response.data.schedule,
        ].filter(Boolean),
      } : current);
      setSelectedTime('');
      notifyScheduleRequestCreated(response.data?.barbershop?.id || barbershop?.id);
    } catch (requestError) {
      setError(requestError?.response?.data?.error || 'Nao foi possivel solicitar o agendamento agora.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="public-booking-shell loading">
        <BarberProWordmark />
        <p>Carregando agenda...</p>
      </main>
    );
  }

  if (error && !page) {
    return (
      <main className="public-booking-shell loading">
        <BarberProWordmark />
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="public-booking-shell" style={{ '--booking-accent-color': bookingAccentColor }}>
      <section className="public-booking-frame">
        <aside
          className="public-booking-hero"
          style={bookingLogoUrl ? { backgroundImage: `linear-gradient(90deg, rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0.78)), url("${bookingLogoUrl}")` } : undefined}
        >
          <div className="public-booking-brand">
            <BarberProLogoMark />
            <div>
              <strong>BarberPro</strong>
              <span>IA Dreams</span>
            </div>
          </div>
          <div className="public-booking-hero-copy">
            <h1>{bookingDisplayName}</h1>
            <p>{bookingSlogan}</p>
          </div>
          <div className="public-booking-powered">Powered by BarberPro IA DREAMS</div>
        </aside>

        <form className="public-booking-panel" onSubmit={submitBooking}>
          <div className={`public-booking-mobile-brand shop-cover social-profile ${bookingMobileLogoUrl ? 'has-mobile-cover' : 'no-mobile-cover'}`}>
            {bookingMobileLogoUrl ? (
              <div className="public-shop-cover-logo has-image">
                <img src={bookingMobileLogoUrl} alt={`Capa ${bookingDisplayName}`} />
              </div>
            ) : null}
            <div className={`public-booking-profile-logo mobile ${bookingProfileLogoUrl ? 'has-image' : ''}`}>
              {bookingProfileLogoUrl ? (
                <img src={bookingProfileLogoUrl} alt={`Logo ${bookingDisplayName}`} />
              ) : (
                <BarberProLogoMark />
              )}
            </div>
            <h1>{bookingDisplayName}</h1>
            <p>{bookingSlogan}</p>
          </div>

          <section className="public-booking-step">
            <h2><span>1</span> Escolha o profissional</h2>
            <div className="public-card-grid professionals" onPointerDown={handleRailPointerDown} onPointerMove={handleRailPointerMove} onPointerUp={handleRailPointerEnd} onPointerCancel={handleRailPointerEnd} onClickCapture={handleRailClickCapture}>
              {professionals.map((professional) => (
                <button
                  key={professional.id}
                  type="button"
                  className={selectedProfessionalId === professional.id ? 'selected' : ''}
                  onClick={() => {
                    setSelectedProfessionalId(professional.id);
                    setSelectedTime('');
                    setResult(null);
                  }}
                >
                  <i style={{ '--avatar-color': professional.color || '#2563eb' }}>{initials(professional.name)}</i>
                  <strong>{professional.name}</strong>
                  <small>Barbeiro</small>
                </button>
              ))}
            </div>
          </section>

          <section className="public-booking-step">
            <h2><span>2</span> Escolha o servico</h2>
            <div className="public-card-grid services" onPointerDown={handleRailPointerDown} onPointerMove={handleRailPointerMove} onPointerUp={handleRailPointerEnd} onPointerCancel={handleRailPointerEnd} onClickCapture={handleRailClickCapture}>
              {services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  className={selectedServiceId === service.id ? 'selected' : ''}
                  onPointerUp={() => {
                    if (railDragRef.current.moved) return;
                    setSelectedServiceId(service.id);
                    setResult(null);
                  }}
                  onClick={() => {
                    setSelectedServiceId(service.id);
                    setResult(null);
                  }}
                >
                  <Scissors size={24} />
                  <strong>{service.name}</strong>
                  <small>{money(service.priceCents)}</small>
                </button>
              ))}
            </div>
          </section>

          {bookingPlans.length > 0 && (
            <section className={`public-booking-plans-box ${showPublicPlans ? 'open' : ''}`}>
              <button
                type="button"
                className="public-booking-plans-toggle"
                onClick={() => setShowPublicPlans((current) => !current)}
              >
                <span>
                  <Tag size={17} />
                  Planos da barbearia
                </span>
                <ChevronRight size={17} />
              </button>

              {showPublicPlans && (
                <div className="public-booking-plans-list">
                  {bookingPlans.map((plan) => (
                    <article key={plan.id || plan.title}>
                      <div>
                        <strong>{plan.title}</strong>
                        {plan.description && <small>{plan.description}</small>}
                      </div>
                      {plan.priceText && <span>{plan.priceText}</span>}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="public-booking-step">
            <h2><span>3</span> Data e horário</h2>
            <div className="public-date-row">
              <button
                type="button"
                onClick={() => changeDate(-1)}
                aria-label="Dia anterior"
                disabled={selectedDate <= currentDateKey}
              >
                <ArrowLeft size={18} />
              </button>
              <strong>{dateLabel}</strong>
              <button type="button" onClick={() => changeDate(1)} aria-label="Proximo dia">
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="public-week-strip">
              {weekDays.map((day) => {
                const isPastDay = day.date < currentDateKey;
                return (
                  <button
                    key={day.date}
                    type="button"
                    className={`${day.date === selectedDate ? 'active' : ''} ${isPastDay ? 'past' : ''}`}
                    disabled={isPastDay}
                    aria-disabled={isPastDay}
                    onClick={() => {
                      if (isPastDay) return;
                      setSelectedDate(day.date);
                      setSelectedTime('');
                      setResult(null);
                    }}
                  >
                    <span>{day.weekday}</span>
                    <strong>{day.day}</strong>
                  </button>
                );
              })}
            </div>
            <div className="public-time-grid">
              {availableSlots.length === 0 && <p>{selectedDateIsPast ? 'Esse dia já passou.' : selectedDateIsClosed ? 'A barbearia não atende neste dia.' : 'Nenhum horário disponível para esta data.'}</p>}
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={selectedTime === slot ? 'selected' : ''}
                  onClick={() => {
                    setSelectedTime(slot);
                    setResult(null);
                  }}
                >
                  {slot}
                </button>
              ))}
            </div>
          </section>

          <section className="public-booking-step">
            <h2><span>4</span> Seus dados</h2>
            <div className="public-client-grid">
              <label>
                <span>Nome</span>
                <input value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder="Digite seu nome" />
              </label>
              <label>
                <span>WhatsApp</span>
                <input
                  value={clientContact}
                  onChange={(event) => setClientContact(formatWhatsAppInput(event.target.value))}
                  placeholder="(00) 00000-0000"
                  inputMode="tel"
                  maxLength={16}
                />
              </label>
            </div>
          </section>

          {error && <p className="public-booking-error">{error}</p>}
          {result && (
            <div className="public-booking-success booking-confirmation-result">
              <strong>{result.schedule?.status === 'confirmed' ? 'Agendamento confirmado!' : 'Solicitação enviada!'}</strong>
              <span>
                {result.schedule?.status === 'confirmed'
                  ? `Seu horário com ${result.schedule?.professionalName || selectedProfessional?.name || 'o profissional'} foi reservado com sucesso.`
                  : 'A barbearia recebeu sua solicitação e fará a confirmação.'}
              </span>
            </div>
          )}

          <button className="public-booking-submit" type="button" disabled={saving} onClick={submitBooking}>
            <CalendarPlus size={19} />
            {saving ? (automaticConfirmation ? 'Confirmando...' : 'Solicitando...') : (automaticConfirmation ? 'Confirmar agendamento' : 'Solicitar agendamento')}
          </button>

          <aside className="public-booking-summary">
            <h2><span>5</span> {result ? (result.schedule?.status === 'confirmed' ? 'Confirmado com sucesso' : 'Solicitado com sucesso') : 'Resumo do agendamento'}</h2>
            <ul>
              <li><UserRound size={16} /> {selectedProfessional?.name || 'Profissional'}</li>
              <li><Scissors size={16} /> {selectedService?.name || 'Serviço'} {selectedService ? `- ${money(selectedService.priceCents)}` : ''}</li>
              <li><CalendarClock size={16} /> {formatDate(selectedDate)} {selectedTime || '--:--'}</li>
              <li><Phone size={16} /> {clientContact || 'WhatsApp para confirmação'}</li>
            </ul>
            {result && (
              <p>
                {result.schedule?.status === 'confirmed'
                  ? `Reserva confirmada com ${result.schedule?.professionalName || selectedProfessional?.name || 'o profissional'}.`
                  : 'Em breve a barbearia entrará em contato para confirmar seu horário.'}
              </p>
            )}
          </aside>
        </form>
      </section>
    </main>
  );
}
function AuthGateway({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [showSupportNotice, setShowSupportNotice] = useState(false);

  if (mode === 'login') {
    return (
      <>
        <LoginScreenV3
          onAuthenticated={onAuthenticated}
          onCreateAccount={() => setShowSupportNotice(true)}
        />
        {showSupportNotice && (
          <SupportSignupNotice onClose={() => setShowSupportNotice(false)} />
        )}
      </>
    );
  }

  if (mode === 'register') {
    return (
      <RegisterScreenV2
        onAuthenticated={onAuthenticated}
        onBack={() => setMode('login')}
      />
    );
  }

  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <div className="brand-mark">
          <Scissors size={28} />
        </div>
        <p className="eyebrow">IA Dreams</p>
        <h1>IA Dreams</h1>
        <p className="brand-copy">
          Controle atendimentos, comissões e fechamento da barbearia sem depender
          de caderno.
        </p>
      </section>

      <section className="auth-card">
        {mode === 'login' && (
          <LoginScreen
            onAuthenticated={onAuthenticated}
            onCreateAccount={() => setMode('register')}
          />
        )}

        {mode === 'register' && (
          <RegisterScreenV2
            onAuthenticated={onAuthenticated}
            onBack={() => setMode('login')}
          />
        )}
      </section>
    </main>
  );
}

function SupportSignupNotice({ onClose }) {
  return (
    <div className="support-signup-overlay" role="dialog" aria-modal="true" aria-labelledby="support-signup-title">
      <div className="support-signup-card">
        <button type="button" className="support-signup-close" onClick={onClose} aria-label="Fechar aviso">
          <X size={18} />
        </button>
        <div className="support-signup-icon">
          <UserPlus size={24} />
        </div>
        <h2 id="support-signup-title">Criação de conta liberada pelo suporte</h2>
        <p>
          No momento, novas contas são ativadas pela equipe BarberPro. Para criar sua conta,
          fale conosco pelo WhatsApp: <strong>(51) 99793-2297</strong>.
        </p>
        <a href="https://wa.me/5551997932297" target="_blank" rel="noreferrer">
          Falar com suporte
        </a>
      </div>
    </div>
  );
}

function LoginScreenV3({ onAuthenticated, onCreateAccount }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', { email, password });

      if (response.data.error) {
        setError('E-mail ou senha invalidos. Tente novamente.');
        return;
      }

      onAuthenticated(response.data, remember);
    } catch {
      setError('Nao foi possivel entrar agora. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#050506] px-4 py-4 text-ia-text antialiased sm:px-6 lg:p-5">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="mx-auto grid min-h-[calc(100vh-32px)] w-full max-w-[1560px] overflow-hidden rounded-[18px] border border-white/15 bg-black shadow-ia lg:min-h-[calc(100vh-64px)] lg:grid-cols-[1.72fr_0.88fr]"
      >
        <div className="relative hidden min-h-full overflow-hidden lg:block">
          <img
            src={barberproLoginHero}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.08)_0%,rgba(0,0,0,.10)_52%,rgba(0,0,0,.70)_86%,rgba(0,0,0,.92)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_59%_40%,rgba(255,255,255,.12),transparent_16%)]" />
          <div className="absolute right-[13%] top-[22%] flex flex-col items-center text-center">
            <BarberProLogoMark size="large" />
            <h1 className="m-0 mt-4 text-[36px] font-semibold leading-none tracking-[-0.03em] text-white">
              BarberPro
            </h1>
            <p className="m-0 mt-4 max-w-[180px] text-[12px] font-normal uppercase leading-[1.55] tracking-[0.18em] text-white/65">
              Gestão completa para barbearias
            </p>
          </div>
        </div>

        <div className="flex min-h-[calc(100vh-32px)] items-center justify-center px-5 py-10 lg:min-h-0 lg:px-8">
          <div className="w-full max-w-[380px] rounded-[20px] border border-white/10 bg-[#08090A]/90 px-6 py-7 shadow-ia backdrop-blur lg:px-7 lg:py-8">
            <div className="mb-7 flex flex-col items-center text-center">
              <BarberProLogoMark />
              <h1 className="m-0 mt-3 text-[34px] font-semibold leading-none tracking-[-0.03em] text-white">
                BarberPro
              </h1>
              <p className="m-0 mt-3 text-[14px] font-normal text-ia-muted">
                Faça login para continuar
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="relative block">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ia-muted">
                  <Mail size={18} strokeWidth={1.8} />
                </span>
                <input
                  className="h-12 w-full rounded-[8px] border border-white/10 bg-[#0D0E10] pl-12 pr-4 text-[14px] font-normal text-white outline-none transition duration-ia placeholder:text-ia-placeholder focus:border-white/70"
                  type="email"
                  placeholder="E-mail"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label className="relative block">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ia-muted">
                  <Lock size={18} strokeWidth={1.8} />
                </span>
                <input
                  className="h-12 w-full rounded-[8px] border border-white/10 bg-[#0D0E10] pl-12 pr-12 text-[14px] font-normal text-white outline-none transition duration-ia placeholder:text-ia-placeholder focus:border-white/70"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Senha"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2 flex h-8 w-8 appearance-none items-center justify-center rounded-full border-0 bg-transparent p-0 text-ia-muted shadow-none transition duration-ia hover:bg-white/5 hover:text-white"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? (
                    <EyeOff size={17} strokeWidth={1.8} />
                  ) : (
                    <Eye size={17} strokeWidth={1.8} />
                  )}
                </button>
              </label>

              <div className="flex items-center justify-between gap-4 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] font-normal text-ia-muted">
                  <input
                    className="peer sr-only"
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                  />
                  <span className="flex h-4 w-4 items-center justify-center rounded-[4px] border border-white/10 bg-[#0D0E10] text-transparent transition duration-ia peer-checked:border-white peer-checked:bg-white peer-checked:text-black">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  Lembrar de mim
                </label>
                <button
                  type="button"
                  className="appearance-none border-0 bg-transparent p-0 text-[13px] font-normal text-white/80 shadow-none transition duration-ia hover:text-white"
                >
                  Esqueci minha senha
                </button>
              </div>

              {error && (
                <div className="rounded-[8px] border border-ia-error/30 bg-ia-error/10 px-4 py-3 text-[13px] text-white">
                  {error}
                </div>
              )}

              <button
                className="h-[48px] w-full appearance-none rounded-[8px] border-0 bg-white text-[14px] font-medium text-black shadow-none transition duration-ia hover:scale-[1.01] hover:bg-[#F2F2F2] disabled:cursor-not-allowed disabled:opacity-70"
                disabled={loading}
              >
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-4 text-center text-[13px] font-normal text-ia-muted">
              <div className="h-px flex-1 bg-white/5" />
              <span>ou continue com</span>
              <div className="h-px flex-1 bg-white/5" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-label="Continuar com Google"
                className="flex h-[46px] appearance-none items-center justify-center gap-2 rounded-[8px] border border-white/10 bg-transparent p-0 text-[13px] font-normal text-white/85 shadow-none transition duration-ia hover:bg-white/5"
              >
                <GoogleMark />
                Google
              </button>
              <button
                type="button"
                aria-label="Continuar com Apple"
                className="flex h-[46px] appearance-none items-center justify-center gap-2 rounded-[8px] border border-white/10 bg-transparent p-0 text-[13px] font-normal text-white/85 shadow-none transition duration-ia hover:bg-white/5"
              >
                <AppleMark />
                Apple
              </button>
            </div>

            <div className="mt-9 text-center text-[14px] font-normal text-ia-muted">
              Não tem uma conta?{' '}
              <button
                type="button"
                onClick={onCreateAccount}
                className="appearance-none border-0 bg-transparent p-0 text-white shadow-none transition duration-ia hover:text-ia-muted"
              >
                Criar conta
              </button>
            </div>
          </div>
        </div>
      </motion.section>
    </main>
  );
}

function BarberProLogoMark({ size = 'default' }) {
  const boxClass =
    size === 'large'
      ? 'h-14 w-14 rounded-[12px]'
      : size === 'sidebar'
        ? 'h-[52px] w-[52px] rounded-[14px]'
        : 'h-12 w-12 rounded-[10px]';

  return (
    <div
      className={`${boxClass} flex items-center justify-center border border-white/10 bg-white/10 shadow-[0_0_24px_rgba(255,255,255,.14)] backdrop-blur`}
    >
      <svg className="barberpro-logo-glyph" viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M20.5 10.5h15.8c8.2 0 13.3 4.5 13.3 11.5 0 4.3-2.3 7.7-6.1 9.4 4.8 1.6 7.5 5.4 7.5 10.3 0 7.3-5.7 11.8-14.4 11.8H20.5v-43Zm11.8 17.7h3c3 0 4.8-1.7 4.8-4.4 0-2.8-1.8-4.4-4.8-4.4h-3v8.8Zm0 16.9h3.9c3.3 0 5.3-1.8 5.3-4.8 0-2.9-2-4.7-5.3-4.7h-3.9v9.5Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

function LoginScreenV2({ onAuthenticated, onCreateAccount }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', { email, password });

      if (response.data.error) {
        setError('E-mail ou senha invalidos. Tente novamente.');
        return;
      }

      onAuthenticated(response.data, remember);
    } catch {
      setError('Nao foi possivel entrar agora. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-ia-bg px-5 py-8 text-ia-text antialiased md:px-8">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="mx-auto grid min-h-[calc(100vh-64px)] w-full max-w-ia items-center gap-16 lg:grid-cols-[minmax(320px,480px)_minmax(380px,440px)] lg:justify-center"
      >
        <div className="hidden lg:block">
          <div className="relative mb-8 inline-block pb-4">
            <h1 className="m-0 text-[64px] font-semibold leading-[0.78] tracking-[-0.03em] text-white">
              BarberPro
            </h1>
            <p className="absolute right-0 top-[62px] m-0 text-right text-[16px] font-normal uppercase leading-none tracking-[0.18em] text-ia-muted">
              IA Dreams
            </p>
          </div>
          <p className="max-w-[410px] text-[18px] font-normal leading-8 text-ia-muted">
            Controle atendimentos, comissões e fechamento da barbearia sem depender de caderno.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[430px] lg:rounded-iaCard lg:border lg:border-ia-border lg:bg-ia-surface lg:p-8 lg:shadow-ia">
          <div className="mb-14 lg:mb-10">
            <div className="relative mb-8 inline-block pb-4 lg:hidden">
              <h1 className="m-0 text-[48px] font-semibold leading-[0.78] tracking-[-0.03em] text-white">
                BarberPro
              </h1>
              <p className="absolute right-0 top-[45px] m-0 text-right text-[12px] font-normal uppercase leading-none tracking-[0.18em] text-ia-muted">
                IA Dreams
              </p>
            </div>
            <div className="space-y-1">
              <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-white lg:text-[36px]">
                Bem-vindo de volta!
              </h2>
              <p className="text-[16px] font-normal text-ia-muted">
                Faça login para continuar
              </p>
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-3 block text-[14px] font-normal text-white">E-mail</span>
              <input
                className="h-14 w-full rounded-iaInput border border-ia-border bg-ia-card px-4 text-[16px] font-normal text-white outline-none transition duration-ia placeholder:text-ia-placeholder focus:border-white"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>

            <label className="block">
              <span className="mb-3 block text-[14px] font-normal text-white">Senha</span>
              <div className="relative">
                <input
                  className="h-14 w-full rounded-iaInput border border-ia-border bg-ia-card px-4 pr-12 text-[16px] font-normal text-white outline-none transition duration-ia placeholder:text-ia-placeholder focus:border-white"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Sua senha"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2 flex h-10 w-10 appearance-none items-center justify-center rounded-full border-0 bg-transparent p-0 text-ia-muted shadow-none transition duration-ia hover:bg-white/5 hover:text-white [&_svg]:block"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? (
                    <EyeOff size={20} strokeWidth={2} />
                  ) : (
                    <Eye size={20} strokeWidth={2} />
                  )}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-[14px] font-normal text-ia-muted">
                <input
                  className="peer sr-only"
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                <span className="flex h-4 w-4 items-center justify-center rounded-[4px] border border-ia-border bg-ia-card text-transparent transition duration-ia peer-checked:border-white peer-checked:bg-white peer-checked:text-black">
                  <Check size={12} strokeWidth={3} />
                </span>
                Manter conectado
              </label>
              <button
                type="button"
                className="appearance-none border-0 bg-transparent p-0 text-[14px] font-normal text-white shadow-none transition duration-ia hover:text-ia-muted"
              >
                Esqueceu a senha?
              </button>
            </div>

            {error && (
              <div className="rounded-iaInput border border-ia-error/30 bg-ia-error/10 px-4 py-3 text-[14px] text-white">
                {error}
              </div>
            )}

            <button
              className="h-[52px] w-full rounded-iaButton bg-white text-[16px] font-medium text-black transition duration-ia hover:scale-[1.02] hover:bg-[#F2F2F2] disabled:cursor-not-allowed disabled:opacity-70"
              disabled={loading}
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <div className="my-10 text-center text-[14px] font-normal text-ia-muted lg:my-8">
            ou continuar com
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              aria-label="Continuar com Google"
              className="flex h-[56px] items-center justify-center rounded-iaButton border border-ia-border bg-transparent transition duration-ia hover:bg-white/5"
            >
              <GoogleMark />
            </button>
            <button
              type="button"
              aria-label="Continuar com Apple"
              className="flex h-[56px] items-center justify-center rounded-iaButton border border-ia-border bg-transparent text-white transition duration-ia hover:bg-white/5"
            >
              <AppleMark />
            </button>
          </div>

          <div className="mt-12 text-center text-[16px] font-normal text-ia-muted lg:mt-8">
            <div className="mb-8 h-px w-full bg-white/10" />
            Não tem uma conta?{' '}
            <button
              type="button"
              onClick={onCreateAccount}
              className="appearance-none border-0 bg-transparent p-0 text-white shadow-none transition duration-ia hover:text-ia-muted"
            >
              Criar conta
            </button>
          </div>
        </div>
      </motion.section>
    </main>
  );
}

function LoginScreen({ onAuthenticated, onCreateAccount }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', { email, password });

      if (response.data.error) {
        setError('E-mail ou senha inválidos. Tente novamente.');
        return;
      }

      onAuthenticated(response.data, remember);
    } catch {
      setError('Não foi possível entrar agora. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AuthHeader
        icon={<Lock size={22} />}
        title="Entrar"
        subtitle="Acesse sua barbearia para registrar atendimentos."
      />

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          E-mail
          <input
            type="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label>
          Senha
          <input
            type="password"
            placeholder="Sua senha"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          Manter conectado
        </label>

        {error && <Message tone="error">{error}</Message>}

        <button className="primary-action compact" disabled={loading}>
          <Check size={18} />
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <div className="auth-links">
        <button type="button" onClick={onCreateAccount}>
          Criar conta
        </button>
        <span>Recuperação de senha em breve</span>
      </div>
    </>
  );
}

function GoogleMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.4c-.2 1.2-.9 2.2-1.9 2.9v2.4h3.1c1.8-1.7 3-4.1 3-7.1Z" />
      <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.1-2.4c-.9.6-2 .9-3.5.9-2.7 0-4.9-1.8-5.7-4.2H3.1v2.5C4.8 19.7 8.2 22 12 22Z" />
      <path fill="#FBBC05" d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.7H3.1C2.4 9 2 10.5 2 12s.4 3 1.1 4.3l3.2-2.5Z" />
      <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C16.9 3 14.7 2 12 2 8.2 2 4.8 4.3 3.1 7.7l3.2 2.5C7.1 7.8 9.3 6 12 6Z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M17.2 13.1c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.1-1.7-1.3-.1-2.6.8-3.2.8-.7 0-1.7-.8-2.8-.8-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7s1.7.7 2.8.7c1.2 0 2-1 2.7-2.1.8-1.2 1.1-2.3 1.1-2.4-.1-.1-2.4-1-2.4-3.4ZM15 6.8c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.7-1 1.7-.9 2.6 1 .1 1.9-.5 2.5-1.2Z" />
    </svg>
  );
}

function RegisterScreen({ onAuthenticated, onBack }) {
  const [form, setForm] = useState({
    name: '',
    barbershopName: '',
    email: '',
    contact: '',
    password: '',
    confirmPassword: '',
    partnerCode: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordIssues = getPasswordIssues(form.password);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (passwordIssues.length > 0) {
      setError('Complete os requisitos da senha antes de criar a conta.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/auth/register', form);

      if (response.data.error) {
        setError(response.data.error);
        return;
      }

      onAuthenticated(response.data, false);
    } catch {
      setError('Não foi possível criar sua conta agora.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <BackButton onClick={onBack} />
      <AuthHeader
        icon={<UserPlus size={22} />}
        title="Criar conta"
        subtitle="Cadastre o comprador e a barbearia para comecar."
      />

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Nome do responsável
          <input
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
        </label>

        <label>
          Nome da barbearia
          <input
            value={form.barbershopName}
            onChange={(event) =>
              setForm({ ...form, barbershopName: event.target.value })
            }
            required
          />
        </label>

        <label>
          E-mail
          <input
            type="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
          />
        </label>

        <label>
          Contato
          <input
            placeholder="WhatsApp"
            value={form.contact}
            onChange={(event) => setForm({ ...form, contact: event.target.value })}
            required
          />
        </label>

        <div className="two-columns">
          <label>
            Senha
            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              required
            />
          </label>

          <label>
            Confirmar senha
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(event) =>
                setForm({ ...form, confirmPassword: event.target.value })
              }
              required
            />
          </label>
        </div>

        {passwordIssues.length > 0 && (
          <ul className="password-rules">
            {passwordIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}

        <label>
          Código de parceiro/desconto
          <input
            value={form.partnerCode}
            onChange={(event) =>
              setForm({ ...form, partnerCode: event.target.value })
            }
          />
        </label>

        {error && <Message tone="error">{error}</Message>}

        <button className="primary-action compact" disabled={loading}>
          <Check size={18} />
          {loading ? 'Criando...' : 'Criar conta'}
        </button>
      </form>
    </>
  );
}

function AuthHeader({ icon, title, subtitle }) {
  return (
    <div className="auth-header">
      <div className="auth-icon">{icon}</div>
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  );
}

function BackButton({ onClick }) {
  return (
    <button type="button" className="back-button" onClick={onClick}>
      <ArrowLeft size={18} />
      Voltar
    </button>
  );
}

function Message({ tone, children }) {
  return <div className={`message ${tone}`}>{children}</div>;
}

function RegisterScreenV2({ onAuthenticated, onBack }) {
  const [form, setForm] = useState({
    name: '',
    barbershopName: '',
    email: '',
    contact: '',
    password: '',
    confirmPassword: '',
    partnerCode: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordIssues = getPasswordIssues(form.password);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (passwordIssues.length > 0) {
      setError('Complete os requisitos da senha antes de criar a conta.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/auth/register', {
        ...form,
        partnerCode: form.partnerCode.trim(),
      });

      if (response.data.error) {
        setError(response.data.error);
        return;
      }

      onAuthenticated(response.data, false);
    } catch {
      setError('Não foi possível criar sua conta agora.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#050506] px-4 py-4 text-ia-text antialiased sm:px-6 lg:p-5">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="mx-auto grid min-h-[calc(100vh-32px)] w-full max-w-[1560px] overflow-hidden rounded-[18px] border border-white/15 bg-black shadow-ia lg:min-h-[calc(100vh-64px)] lg:grid-cols-[0.72fr_1fr]"
      >
        <aside className="relative hidden min-h-full overflow-hidden lg:block">
          <img
            src={barberproRegisterHero}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.88)_0%,rgba(0,0,0,.68)_48%,rgba(0,0,0,.20)_100%)]" />
          <div className="absolute inset-0 bg-black/20" />

          <div className="relative z-10 flex min-h-[calc(100vh-64px)] flex-col px-14 py-6">
            <BarberProWordmark />

            <div className="mt-9 max-w-[430px]">
              <span className="hidden">
                Sua barbearia, no próximo nível.
              </span>
              <h1 className="m-0 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
                Gestão completa para barbearias modernas.
              </h1>
              <p className="m-0 mt-4 max-w-[350px] text-[16px] font-normal leading-7 text-white/72">
                Controle atendimentos, profissionais, financeiro e clientes em um só lugar.
              </p>

              <div className="mt-7 space-y-4">
                <RegisterBenefit icon={<BarChart3 size={24} />} title="Mais controle" text="Tenha visão total do seu negócio." />
                <RegisterBenefit icon={<Users size={24} />} title="Mais clientes" text="Organize e fidelize seus clientes." />
                <RegisterBenefit icon={<CircleDollarSign size={24} />} title="Mais resultados" text="Relatórios inteligentes para crescer." />
              </div>
            </div>

            <p className="m-0 mt-auto text-[13px] text-white/70">
              © 2025 IA Dreams. Todos os direitos reservados.
            </p>
          </div>
        </aside>

        <section className="flex min-h-[calc(100vh-32px)] items-start justify-center px-5 py-8 lg:min-h-0 lg:items-center lg:px-8 lg:py-4">
          <div className="w-full max-w-[860px]">
            <button
              type="button"
              onClick={onBack}
              className="mb-6 flex h-10 w-10 appearance-none items-center justify-center rounded-full border-0 bg-transparent p-0 text-[34px] font-normal leading-none text-white shadow-none transition duration-ia hover:bg-white/5 lg:hidden"
              aria-label="Voltar"
            >
              ©
            </button>

            <div className="mb-2 hidden items-center justify-end gap-5 text-[13px] text-white/80 lg:flex">
              <span>Já tem uma conta?</span>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex h-9 appearance-none items-center gap-3 rounded-[10px] border border-white/12 bg-transparent px-4 text-[13px] font-medium text-white shadow-none transition duration-ia hover:bg-white/5"
              >
                Fazer login
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="mb-10 flex flex-col items-center text-center lg:hidden">
              <BarberProLogoMark size="large" />
              <h1 className="m-0 mt-5 text-[40px] font-semibold leading-none tracking-[-0.03em] text-white">
                BarberPro
              </h1>
              <p className="m-0 mt-2 text-[14px] font-normal uppercase tracking-[0.28em] text-white/60">
                IA Dreams
              </p>
            </div>

            <div className="rounded-none border-0 bg-transparent lg:rounded-[20px] lg:border lg:border-white/10 lg:bg-[#111216]/82 lg:px-6 lg:py-4 lg:shadow-ia lg:backdrop-blur">
              <div className="mb-8 lg:mb-3 lg:text-center">
                <div className="mx-auto mb-2 hidden h-10 w-10 items-center justify-center rounded-full bg-white/8 text-white lg:flex">
                  <UserPlus size={20} strokeWidth={1.8} />
                </div>
                <p className="m-0 mb-3 text-[14px] font-medium uppercase tracking-[0.12em] text-white/60 lg:hidden">
                  Criar conta
                </p>
                <h2 className="m-0 text-[36px] font-semibold leading-tight tracking-[-0.03em] text-white lg:text-[28px]">
                  <span className="lg:hidden">Vamos criar sua conta</span>
                  <span className="hidden lg:inline">Criar conta</span>
                </h2>
                <p className="m-0 mt-3 max-w-[360px] text-[18px] leading-8 text-ia-muted lg:mx-auto lg:mt-1 lg:text-[13px] lg:leading-5">
                  <span className="lg:hidden">Preencha os dados abaixo para começar a usar o BarberPro.</span>
                  <span className="hidden lg:inline">Preencha os dados abaixo para começar.</span>
                </p>
              </div>

              <form className="space-y-4 lg:space-y-3" onSubmit={handleSubmit}>
                <div className="grid gap-4 lg:grid-cols-2 lg:gap-3">
                  <RegisterField
                    icon={<UserRound size={24} />}
                    label="Nome do responsável"
                    placeholder="Digite o nome do responsável"
                    value={form.name}
                    onChange={(value) => setForm({ ...form, name: value })}
                    required
                  />
                  <RegisterField
                    icon={<Store size={24} />}
                    label="Nome da barbearia"
                    placeholder="Digite o nome da barbearia"
                    value={form.barbershopName}
                    onChange={(value) => setForm({ ...form, barbershopName: value })}
                    required
                  />
                  <RegisterField
                    icon={<Mail size={24} />}
                    label="E-mail"
                    type="email"
                    placeholder="seu@email.com.br"
                    value={form.email}
                    onChange={(value) => setForm({ ...form, email: value })}
                    required
                  />
                  <RegisterField
                    icon={<Phone size={24} />}
                    label="Contato (WhatsApp)"
                    placeholder="(00) 00000-0000"
                    value={form.contact}
                    onChange={(value) => setForm({ ...form, contact: value })}
                    required
                  />
                  <RegisterPasswordField
                    label="Senha"
                    placeholder="Digite sua senha"
                    value={form.password}
                    visible={showPassword}
                    onToggle={() => setShowPassword(!showPassword)}
                    onChange={(value) => setForm({ ...form, password: value })}
                  />
                  <RegisterPasswordField
                    label="Confirmar senha"
                    placeholder="Digite novamente sua senha"
                    value={form.confirmPassword}
                    visible={showConfirmPassword}
                    onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                    onChange={(value) => setForm({ ...form, confirmPassword: value })}
                  />
                </div>

                {passwordIssues.length > 0 && (
                  <div className="rounded-[14px] border border-ia-warning/25 bg-ia-warning/10 px-4 py-3 text-[13px] leading-6 text-white/80">
                    Falta: {passwordIssues.join(', ')}.
                  </div>
                )}

                <RegisterField
                  icon={<Tag size={24} />}
                  label="Código do parceiro"
                  optionalLabel="opcional"
                  placeholder="Digite o código do parceiro"
                  value={form.partnerCode}
                  onChange={(value) => setForm({ ...form, partnerCode: value })}
                  fullWidth
                />

                {error && (
                  <div className="rounded-[14px] border border-ia-error/30 bg-ia-error/10 px-4 py-3 text-[14px] text-white">
                    {error}
                  </div>
                )}

                <button
                  className="mt-6 flex h-[84px] w-full appearance-none items-center justify-center gap-4 rounded-[12px] border-0 bg-white text-[24px] font-semibold text-black shadow-none transition duration-ia hover:scale-[1.01] hover:bg-[#F2F2F2] disabled:cursor-not-allowed disabled:opacity-70 lg:mt-3 lg:h-11 lg:text-[15px]"
                  disabled={loading}
                >
                  <UserPlus size={30} strokeWidth={2} className="lg:h-[22px] lg:w-[22px]" />
                  {loading ? 'Criando...' : 'Criar conta'}
                </button>
              </form>

              <div className="my-8 flex items-center gap-5 text-center text-[16px] uppercase text-ia-muted lg:my-3 lg:text-[12px]">
                <div className="h-px flex-1 bg-white/8" />
                <span>ou</span>
                <div className="h-px flex-1 bg-white/8" />
              </div>

              <button
                type="button"
                className="flex h-[82px] w-full appearance-none items-center justify-center gap-4 rounded-[12px] border border-white/12 bg-transparent p-0 text-[23px] font-semibold text-white shadow-none transition duration-ia hover:bg-white/5 lg:h-11 lg:text-[15px]"
              >
                <GoogleMark />
                Continuar com Google
              </button>

              <p className="m-0 mt-8 text-center text-[17px] text-ia-muted lg:hidden">
                Já tem uma conta?{' '}
                <button
                  type="button"
                  onClick={onBack}
                  className="appearance-none border-0 bg-transparent p-0 text-white shadow-none"
                >
                  Fazer login
                </button>
              </p>

              <p className="m-0 mt-3 hidden text-center text-[12px] text-white/55 lg:block [@media(max-height:760px)]:lg:hidden">
                Ao criar uma conta, você concorda com nossos{' '}
                <span className="text-white underline">Termos de Uso</span> e{' '}
                <span className="text-white underline">Política de Privacidade</span>.
              </p>
            </div>
          </div>
        </section>
      </motion.section>
    </main>
  );
}

function BarberProWordmark() {
  return (
    <div className="flex flex-col items-center text-center">
      <BarberProLogoMark />
      <p className="m-0 mt-3 text-[30px] font-semibold leading-none tracking-[-0.03em] text-white">
        BarberPro
      </p>
      <p className="m-0 mt-1 text-[12px] uppercase tracking-[0.28em] text-white/70">
        IA Dreams
      </p>
    </div>
  );
}

function RegisterBenefit({ icon, title, text }) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-white/8 text-white">
        {icon}
      </div>
      <div>
        <p className="m-0 text-[16px] font-semibold text-white">{title}</p>
        <p className="m-0 mt-1 text-[13px] text-white/70">{text}</p>
      </div>
    </div>
  );
}

function RegisterField({
  icon,
  label,
  optionalLabel,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
}) {
  return (
    <label className="block">
      <span className="mb-1.5 hidden text-[13px] font-semibold text-white lg:block">
        {label}
        {optionalLabel && <span className="font-normal text-ia-muted"> ({optionalLabel})</span>}
      </span>
      <div className="relative flex min-h-[88px] items-center rounded-[12px] border border-white/12 bg-black/25 transition duration-ia focus-within:border-white/65 lg:min-h-[42px] lg:rounded-[8px]">
        <span className="pointer-events-none absolute left-7 flex text-ia-muted lg:left-4 [&_svg]:h-7 [&_svg]:w-7 lg:[&_svg]:h-[16px] lg:[&_svg]:w-[16px]">
          {icon}
        </span>
        <div className="w-full pl-[86px] pr-5 lg:pl-10">
          <span className="block text-[18px] font-semibold text-white lg:hidden">
            {label}
            {optionalLabel && <span className="font-normal text-ia-muted"> ({optionalLabel})</span>}
          </span>
          <input
            className="mt-2 w-full appearance-none border-0 bg-transparent p-0 text-[20px] font-normal text-white outline-none placeholder:text-ia-placeholder lg:mt-0 lg:text-[13px]"
            type={type}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            required={required}
          />
        </div>
      </div>
    </label>
  );
}

function RegisterPasswordField({ label, placeholder, value, visible, onToggle, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 hidden text-[13px] font-semibold text-white lg:block">
        {label}
      </span>
      <div className="relative flex min-h-[88px] items-center rounded-[12px] border border-white/12 bg-black/25 transition duration-ia focus-within:border-white/65 lg:min-h-[42px] lg:rounded-[8px]">
        <span className="pointer-events-none absolute left-7 flex text-ia-muted lg:left-4">
          <Lock size={28} className="lg:h-[16px] lg:w-[16px]" />
        </span>
        <div className="w-full pl-[86px] pr-16 lg:pl-10 lg:pr-10">
          <span className="block text-[18px] font-semibold text-white lg:hidden">{label}</span>
          <input
            className="mt-2 w-full appearance-none border-0 bg-transparent p-0 text-[20px] font-normal text-white outline-none placeholder:text-ia-placeholder lg:mt-0 lg:text-[13px]"
            type={visible ? 'text' : 'password'}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            required
          />
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-6 top-1/2 flex h-10 w-10 -translate-y-1/2 appearance-none items-center justify-center rounded-full border-0 bg-transparent p-0 text-ia-muted shadow-none transition duration-ia hover:bg-white/5 hover:text-white lg:right-3 lg:h-7 lg:w-7"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        >
          {visible ? <EyeOff size={28} className="lg:h-[16px] lg:w-[16px]" /> : <Eye size={28} className="lg:h-[16px] lg:w-[16px]" />}
        </button>
      </div>
    </label>
  );
}

function AppPageHeader({ title, subtitle, action, className = '' }) {
  const classes = ['app-page-header', !subtitle ? 'no-subtitle' : '', className].filter(Boolean).join(' ');

  return (
    <section className={classes}>
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {action ? <div className="app-page-header-action">{action}</div> : null}
    </section>
  );
}

function PageTitle({ title, subtitle, action }) {
  return <AppPageHeader title={title} subtitle={subtitle} action={action} className="page-title" />;
}

function ManagementGreeting({ user, users = [] }) {
  const ownerUser = users.find((item) => item.role === 'owner') || null;
  const greetingUser = user?.masterMode || user?.role === 'admin' ? ownerUser || user : user;
  const firstName = String(greetingUser?.name || 'Joao').trim().split(' ')[0] || 'Joao';

  return (
    <AppPageHeader
      className="management-greeting"
      title={<>Olá, {firstName}! <span aria-hidden="true">{'\uD83D\uDC4B'}</span></>}
      subtitle="Aqui está um resumo da sua barbearia."
    />
  );
}
function AppHeader({ onBack, onLogout, notifications = [], readNotificationIds = [], onMarkNotificationsRead, onNavigate }) {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef(null);
  const unreadNotifications = notifications.filter((item) => !readNotificationIds.includes(item.id));


  useEffect(() => {
    function updateFullscreenState() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    document.addEventListener('fullscreenchange', updateFullscreenState);
    return () => document.removeEventListener('fullscreenchange', updateFullscreenState);
  }, []);

  useEffect(() => {
    if (!notificationsOpen) {
      return undefined;
    }

    function closeOnOutside(event) {
      if (!notificationsRef.current?.contains(event.target)) {
        setNotificationsOpen(false);
      }
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
      }
    }

    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('touchstart', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('touchstart', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [notificationsOpen]);

  function handleNotificationClick(notification) {
    onMarkNotificationsRead?.([notification.id]);
    if (notification.screen) {
      onNavigate?.(notification.screen);
    }
    setNotificationsOpen(false);
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      await document.documentElement.requestFullscreen();
    } catch {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  }

  return (
    <header className="barberpro-app-header">
      <button
        type="button"
        className="app-header-action app-header-fullscreen"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
      >
        {isFullscreen ? <Minimize2 size={22} /> : <Maximize2 size={22} />}
      </button>

      {onBack ? (
        <button type="button" className="app-header-action app-header-back" onClick={onBack} aria-label="Voltar">
          <ArrowLeft size={21} />
        </button>
      ) : (
        <span className="app-header-spacer app-header-back" aria-hidden="true" />
      )}

      <div className="app-header-brand">
        <BarberProLogoMark />
        <div>
          <strong>BarberPro</strong>
          <span>IA Dreams</span>
        </div>
      </div>

      <div className="app-header-actions">
        <div className="notifications-anchor" ref={notificationsRef}>
          <button
            type="button"
            className={`app-header-action notification-bell-button ${notificationsOpen ? 'active' : ''}`}
            aria-label="Avisos"
            aria-expanded={notificationsOpen}
            onClick={() => setNotificationsOpen((current) => !current)}
          >
            <Bell size={21} />
            {unreadNotifications.length > 0 && <span className="notification-unread-dot" />}
          </button>

          {notificationsOpen && (
            <>
              <div className="notifications-backdrop" aria-hidden="true" />
              <section className="notifications-popover" aria-label="Notificações">
                <div className="notifications-panel-header">
                  <div>
                    <h2>Notificações</h2>
                    <span>{unreadNotifications.length} novas</span>
                  </div>
                  <button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Fechar notificações">
                    <X size={18} />
                  </button>
                </div>

                <div className="notifications-tabs" aria-label="Filtros de notificações">
                  <button type="button" className="active">Todas</button>
                  <button type="button">Não lidas</button>
                </div>

                <div className="notifications-list">
                  {notifications.length === 0 ? (
                    <div className="notifications-empty">
                      <Bell size={22} />
                      <strong>Nenhum aviso agora</strong>
                      <p>Quando houver algo importante, aparece aqui.</p>
                    </div>
                  ) : (
                    notifications.map((notification) => {
                      const unread = !readNotificationIds.includes(notification.id);
                      return (
                        <button
                          key={notification.id}
                          type="button"
                          className={`notification-item ${unread ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <span className="notification-dot" />
                          <span className={`notification-icon ${notification.tone}`}>{notification.icon}</span>
                          <span className="notification-copy">
                            <strong>{notification.title}</strong>
                            <small>{notification.description}</small>
                          </span>
                          <span className="notification-time">{notification.time}</span>
                        </button>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  className="notifications-read-all"
                  onClick={() => onMarkNotificationsRead?.(notifications.map((item) => item.id))}
                  disabled={unreadNotifications.length === 0}
                >
                  Marcar todas como lidas
                </button>
              </section>
            </>
          )}
        </div>
        <button type="button" className="app-header-action" onClick={onLogout} aria-label="Sair">
          <LogOut size={21} />
        </button>
      </div>

    </header>
  );
}

const MOBILE_NAV_ITEMS = [
  { id: 'management', label: 'Financeiro', icon: <Home size={23} /> },
  { id: 'schedule', label: 'Agendamentos', icon: <CalendarClock size={23} /> },
  { id: 'payments', label: 'Pagamentos', icon: <Plus size={31} />, featured: true },
  { id: 'inventory', label: 'Estoque', icon: <Store size={23} /> },
  { id: 'settings', label: 'Configurações', icon: <SettingsIcon size={23} /> },
];

const DESKTOP_NAV_ITEMS = [
  { id: 'payments', label: 'Pagamentos', icon: <WalletCards size={22} /> },
  { id: 'management', label: 'Financeiro', icon: <Home size={22} /> },
  { id: 'schedule', label: 'Agendamentos', icon: <CalendarClock size={22} /> },
  { id: 'closing', label: 'Relatórios', icon: <BarChart3 size={22} /> },
  { id: 'inventory', label: 'Estoque', icon: <Store size={22} /> },
  { id: 'settings', label: 'Configurações', icon: <SettingsIcon size={22} /> },
];

const SETTINGS_SIDEBAR_ITEMS = [
  { id: 'company', label: 'Empresa', icon: <Store size={17} /> },
  { id: 'account', label: 'Conta do dono', icon: <UserRound size={17} /> },
  { id: 'theme', label: 'Aparência', icon: <Pencil size={17} />, disabled: true },
  { id: 'team', label: 'Equipe', icon: <Users size={17} /> },
  { id: 'services', label: 'Serviços', icon: <Scissors size={17} /> },
  { id: 'payments', label: 'Métodos de pagamento', icon: <CreditCard size={17} /> },
  { id: 'schedule', label: 'Agendamento', icon: <CalendarClock size={17} /> },
  { id: 'legal', label: 'Documentos legais', icon: <FileCheck2 size={17} /> },
];

function AppNavigation({ currentScreen, currentSettingsTab = 'company', settingsMenuOpen = false, onNavigate, barbershop, user }) {
  const currentNavId = currentScreen;
  const supportMessage = buildSupportWhatsAppMessage(user, barbershop);

  return (
    <nav className="app-nav" aria-label="Navegação principal">
      <div className="nav-brand">
        <BarberProLogoMark size="sidebar" />
        <div>
          <strong>BarberPro</strong>
          <span>IA Dreams</span>
        </div>
      </div>

      <div className="nav-items nav-items-desktop">
        {DESKTOP_NAV_ITEMS.map((item) => (
          <React.Fragment key={item.id}>
            <button
              className={currentNavId === item.id ? 'active' : ''}
              onClick={() => onNavigate(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={currentNavId === item.id ? 'page' : undefined}
              type="button"
            >
              {item.icon}
              <span className="nav-label">{item.label}</span>
            </button>
            {item.id === 'settings' && currentScreen === 'settings' && settingsMenuOpen && (
              <div className="nav-settings-submenu">
                {SETTINGS_SIDEBAR_ITEMS.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    className={`${currentSettingsTab === section.id ? 'active' : ''} ${section.disabled ? 'locked' : ''}`.trim()}
                    onClick={() => {
                      if (!section.disabled) onNavigate('settings', section.id);
                    }}
                    title={section.disabled ? `${section.label} - Disponível em breve` : section.label}
                    aria-label={section.disabled ? `${section.label} - Disponível em breve` : section.label}
                    disabled={section.disabled}
                  >
                    {section.icon}
                    <span className="nav-label">{section.label}</span>
                    {section.disabled ? <span className="settings-nav-coming-soon">Em breve</span> : null}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => window.open(buildWhatsAppUrl('51997932297', supportMessage), '_blank', 'noopener,noreferrer')}
                  title="Suporte"
                  aria-label="Suporte"
                >
                  <Phone size={17} />
                  <span className="nav-label">Suporte</span>
                </button>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="nav-items nav-items-mobile">
        {MOBILE_NAV_ITEMS.map((item) => (
        <button
          key={item.id}
          className={`${currentScreen === item.id ? 'active' : ''} ${
            item.featured ? 'featured' : ''
          }`}
          onClick={() => onNavigate(item.id)}
          title={item.label}
          aria-label={item.label}
          aria-current={currentScreen === item.id ? 'page' : undefined}
          type="button"
        >
          {item.icon}
          <span className="nav-label">{item.label}</span>
        </button>
        ))}
      </div>

      <div className="nav-user-card">
        <div className="nav-user-avatar">B</div>
        <div>
          <strong>{barbershop?.name || 'Barbearia'}</strong>
          <span>{user?.role === 'admin' ? 'Admin' : user?.role === 'owner' ? 'Dono' : 'Profissional'}</span>
          <small><i /> Online</small>
        </div>
      </div>
    </nav>
  );
}

function DropdownSelect({ value, options, onChange, ariaLabel, className = '' }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const selectedOption =
    options.find((option) => String(option.value) === String(value)) || options[0];

  useEffect(() => {
    if (!open) return undefined;

    function closeOnOutsideClick(event) {
      if (!dropdownRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  function selectOption(nextValue) {
    onChange(nextValue);
    setOpen(false);
  }

  return (
    <div className={`dropdown-select ${open ? 'open' : ''} ${className}`} ref={dropdownRef}>
      <button
        type="button"
        className="dropdown-select-button"
        onClick={() => setOpen(!open)}
        aria-label={ariaLabel}
        aria-expanded={open}
      >
        {selectedOption?.color && (
          <span className="color-dot" style={{ background: selectedOption.color }} />
        )}
        <span>{selectedOption?.label || 'Selecionar'}</span>
      </button>
      {open && (
        <div className="dropdown-select-menu">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={String(option.value) === String(value) ? 'active' : ''}
              onClick={() => selectOption(option.value)}
            >
              {option.color && (
                <span className="color-dot" style={{ background: option.color }} />
              )}
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminWorkspace({ onLogout, onOpenMaster }) {
  const [summary, setSummary] = useState(null);
  const [barbershops, setBarbershops] = useState([]);
  const [creatingClient, setCreatingClient] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [search, setSearch] = useState('');
  const [openingMaster, setOpeningMaster] = useState(false);
  const [masterError, setMasterError] = useState('');

  async function loadAdminData() {
    const [summaryResponse, barbershopsResponse] = await Promise.all([
      api.get('/admin/summary'),
      api.get('/admin/barbershops'),
    ]);
    setSummary(summaryResponse.data);
    setBarbershops(barbershopsResponse.data);
  }

  useEffect(() => {
    activeBarbershopId = null;
    loadAdminData().catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedClientId && barbershops[0]?.id) {
      setSelectedClientId(barbershops[0].id);
    }
  }, [barbershops, selectedClientId]);

  async function updateClient(client, patch) {
    await api.post(`/admin/barbershops/${client.id}`, patch);
    await loadAdminData();
  }

  async function handleClientCreated() {
    setCreatingClient(false);
    await loadAdminData();
  }

  async function handleOpenSelectedClient() {
    const client = selectedClient;
    if (!client || openingMaster) return;
    setOpeningMaster(true);
    setMasterError('');
    try {
      await onOpenMaster(client);
    } catch (err) {
      setMasterError(err.response?.data?.error || 'Não foi possível acessar este cliente em modo Master.');
    } finally {
      setOpeningMaster(false);
    }
  }

  if (creatingClient) {
    return (
      <RegisterScreenV2
        onAuthenticated={handleClientCreated}
        onBack={() => setCreatingClient(false)}
      />
    );
  }

  const filteredBarbershops = barbershops.filter((item) => {
    const query = normalizeSearch(search);
    if (!query) return true;
    return [item.name, item.ownerName, item.email, item.partnerCode]
      .map(normalizeSearch)
      .some((value) => value.includes(query));
  });
  const selectedClient =
    barbershops.find((item) => item.id === selectedClientId) || filteredBarbershops[0] || barbershops[0] || null;
  const selectedLegalOk = selectedClient?.legalAcceptedVersion === legalDocumentVersion;

  return (
    <main className="admin-master-shell">
      <aside className="admin-master-sidebar">
        <div className="nav-brand admin-master-brand">
          <BarberProLogoMark size="sidebar" />
          <div>
            <strong>BarberPro</strong>
            <span>IA Dreams</span>
          </div>
        </div>
        <div className="admin-master-nav">
          <button className="active" type="button"><Home size={20} /> Clientes</button>
          <button type="button" onClick={() => setCreatingClient(true)}><UserPlus size={20} /> Novo cliente</button>
          <button type="button" onClick={onLogout}><LogOut size={20} /> Sair</button>
        </div>
        <div className="admin-master-note">
          <strong>Conta Master</strong>
          <span>Acesso interno da IA Dreams com auditoria no backend.</span>
        </div>
      </aside>

      <section className="admin-master-content">
        <header className="admin-master-topbar">
          <button type="button" className="admin-master-icon-button" aria-label="Menu">
            <SlidersHorizontal size={20} />
          </button>
          <div className="admin-master-top-actions">
            <button type="button" className="admin-master-icon-button" aria-label="Avisos"><Bell size={20} /></button>
            <button type="button" className="admin-master-icon-button" onClick={onLogout} aria-label="Sair"><LogOut size={20} /></button>
          </div>
        </header>

        <div className="admin-master-page">
          <div className="admin-master-heading">
            <div>
              <h1>Painel Master</h1>
              <p>Selecione um cliente para acompanhar, configurar ou acessar o app dele com segurança.</p>
            </div>
            <button className="admin-master-primary" type="button" onClick={() => setCreatingClient(true)}>
              <UserPlus size={18} /> Novo Cliente
            </button>
          </div>

          <section className="admin-master-metrics">
            <MetricPanel title="Clientes" value={summary?.clientsCount || 0} />
            <MetricPanel title="Ativos" value={summary?.activeClients || 0} />
            <MetricPanel title="Em dia" value={summary?.paidClients || 0} />
            <MetricPanel title="Vencidos" value={summary?.overdueClients || 0} />
            <MetricPanel title="Receita mensal" value={money(summary?.monthlyRecurringRevenueCents || 0)} />
          </section>

          <section className="admin-master-grid">
            <div className="admin-master-card admin-master-list-card">
              <div className="admin-master-card-header">
                <div>
                  <h2>Clientes</h2>
                  <span>{filteredBarbershops.length} encontrado{filteredBarbershops.length === 1 ? '' : 's'}</span>
                </div>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar cliente"
                />
              </div>

              <div className="admin-master-client-list">
                {filteredBarbershops.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={selectedClient?.id === item.id ? 'active' : ''}
                    onClick={() => setSelectedClientId(item.id)}
                  >
                    <span className="admin-client-avatar">{initials(item.name)}</span>
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.ownerName || item.email}</small>
                    </span>
                    <em className={`payment-dot ${item.paymentStatus}`}>{paymentStatusLabel(item.paymentStatus)}</em>
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-master-card admin-master-detail-card">
              {selectedClient ? (
                <>
                  <div className="admin-master-detail-head">
                    <span className="admin-client-avatar large">{initials(selectedClient.name)}</span>
                    <div>
                      <h2>{selectedClient.name}</h2>
                      <p>{selectedClient.ownerName} · {selectedClient.email || 'Sem email'}</p>
                    </div>
                  </div>

                  <div className="admin-master-detail-stats">
                    <span><strong>{selectedClient.professionalsCount}</strong>Profissionais</span>
                    <span><strong>{selectedClient.appointmentsCount}</strong>Atendimentos</span>
                    <span><strong>{money(selectedClient.revenueCents || 0)}</strong>Faturamento</span>
                    <span><strong>{selectedLegalOk ? 'Aceito' : 'Pendente'}</strong>Legal</span>
                  </div>

                  <div className="admin-master-form-grid">
                    <label>
                      <span>Status</span>
                      <select value={selectedClient.status} onChange={(event) => updateClient(selectedClient, { status: event.target.value })}>
                        <option value="trial">Teste</option>
                        <option value="active">Ativo</option>
                        <option value="blocked">Bloqueado</option>
                        <option value="canceled">Cancelado</option>
                      </select>
                    </label>
                    <label>
                      <span>Vencimento</span>
                      <input type="date" defaultValue={selectedClient.paymentDueDate || ''} onBlur={(event) => updateClient(selectedClient, { paymentDueDate: event.target.value })} />
                    </label>
                    <label>
                      <span>Mensalidade</span>
                      <input type="number" min="0" step="0.01" defaultValue={(selectedClient.monthlyPriceCents || 0) / 100} onBlur={(event) => updateClient(selectedClient, { monthlyPriceCents: Math.round(Number(event.target.value || 0) * 100) })} />
                    </label>
                    <label>
                      <span>Cupom</span>
                      <input defaultValue={selectedClient.partnerCode || ''} onBlur={(event) => updateClient(selectedClient, { partnerCode: event.target.value })} />
                    </label>
                  </div>

                  <label className="admin-master-notes">
                    <span>Observações internas</span>
                    <textarea defaultValue={selectedClient.adminNotes || ''} placeholder="Anotações para suporte" onBlur={(event) => updateClient(selectedClient, { adminNotes: event.target.value })} />
                  </label>

                  {masterError && <div className="admin-master-error">{masterError}</div>}

                  <div className="admin-master-actions">
                    <button type="button" className="admin-master-primary" onClick={handleOpenSelectedClient} disabled={openingMaster}>
                      <Eye size={18} /> {openingMaster ? 'Abrindo...' : 'Acessar app como Master'}
                    </button>
                    <button
                      type="button"
                      className="admin-master-secondary"
                      onClick={() => {
                        if (window.confirm(`Exigir novo aceite legal de ${selectedClient.name}?`)) {
                          updateClient(selectedClient, { forceLegalAcceptance: true });
                        }
                      }}
                    >
                      <FileCheck2 size={18} /> Exigir novo aceite
                    </button>
                  </div>
                </>
              ) : (
                <div className="admin-master-empty">Nenhum cliente cadastrado.</div>
              )}
            </div>
          </section>

          {summary?.couponSummary?.length > 0 && (
            <section className="admin-master-card admin-master-coupons">
              <div className="admin-master-card-header">
                <div>
                  <h2>Cupons</h2>
                  <span>Controle de parceiros</span>
                </div>
              </div>
              <div className="admin-master-coupon-grid">
                {summary.couponSummary.map((coupon) => (
                  <MetricPanel
                    key={coupon.code}
                    title={coupon.code}
                    value={`${coupon.count} barbearia${coupon.count === 1 ? '' : 's'}`}
                    hint={coupon.partnerCommissionCents ? `${money(coupon.partnerCommissionCents)} por cliente ativo` : coupon.label}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}
function LegalDocumentsViewer({ defaultDocumentId = 'contract', compact = false }) {
  const [activeDocument, setActiveDocument] = useState(defaultDocumentId);
  const currentDocument = findLegalDocument(activeDocument);

  return (
    <div className={`legal-docs-viewer ${compact ? 'compact' : ''}`}>
      <div className="legal-tabs" role="tablist" aria-label="Documentos legais">
        {legalDocuments.map((document) => (
          <button
            key={document.id}
            type="button"
            role="tab"
            aria-selected={activeDocument === document.id}
            className={activeDocument === document.id ? 'active' : ''}
            onClick={() => setActiveDocument(document.id)}
          >
            {document.label}
          </button>
        ))}
      </div>

      <div className="legal-document-frame">
        <div className="legal-document-panel">
        <div className="legal-document-title-row">
          <div>
            <h2>{currentDocument.title}</h2>
            <span>Versão {legalDocumentVersion}</span>
          </div>
        </div>
        <p>{currentDocument.intro}</p>

        {currentDocument.sections.map(([title, content], index) => (
          <section key={title}>
            <h3>{index + 1}. {title}</h3>
            <p>{content}</p>
          </section>
        ))}
        </div>
      </div>
    </div>
  );
}

function PublicLegalPage({ documentId }) {
  const document = findLegalDocument(documentId);

  return (
    <main className="public-legal-shell">
      <section className="public-legal-frame">
        <header className="public-legal-header">
          <div className="public-booking-brand">
            <BarberProLogoMark />
            <div>
              <strong>BarberPro</strong>
              <span>IA DREAMS</span>
            </div>
          </div>
          <a href={barberProPath('/')} className="public-legal-back">Entrar no app</a>
        </header>

        <div className="public-legal-title">
          <p>Documentos legais</p>
          <h1>{document.title}</h1>
          <span>Versão {legalDocumentVersion}</span>
        </div>

        <LegalDocumentsViewer defaultDocumentId={document.id} />
      </section>
    </main>
  );
}
function LegalAcceptanceScreen({ user, barbershop, onLogout, onAccepted }) {
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canAccept = user.role === 'owner' || user.role === 'admin';
  const documentVersions = legalDocumentVersions();

  async function handleAccept() {
    if (!checked || !canAccept) return;
    setSaving(true);
    setError('');
    try {
      await onAccepted({
        version: legalDocumentVersion,
        documents: documentVersions,
        userAgent: window.navigator?.userAgent || '',
        acceptanceUrl: window.location.href,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Não foi possível registrar o aceite. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="legal-gate">
      <section className="legal-gate-frame">
        <div className="legal-gate-brand">
          <BarberProLogoMark />
          <div>
            <strong>BarberPro</strong>
            <span>IA DREAMS</span>
          </div>
        </div>

        <div className="legal-gate-card">
          <div className="legal-gate-heading">
            <span className="legal-gate-icon"><FileCheck2 size={24} /></span>
            <p>Documentos legais obrigatórios</p>
            <h1>Leia e aceite para continuar</h1>
            <span>
              O acesso da barbearia {barbershop?.name || 'cadastrada'} fica liberado somente após o aceite eletrônico dos documentos abaixo. Versão {legalDocumentVersion}.
            </span>
          </div>

          <LegalDocumentsViewer />

          <div className="legal-proof-box">
            <strong>Registro do aceite</strong>
            <span>Ao aceitar, salvaremos data e hora, usuário, email, barbearia, versão dos documentos, navegador e página de aceite para comprovação futura.</span>
          </div>

          {!canAccept && (
            <div className="legal-gate-warning">
              Apenas o responsável pela barbearia pode aceitar os documentos. Peça para o dono acessar a conta principal.
            </div>
          )}

          {error && <div className="legal-gate-warning">{error}</div>}

          <label className="legal-accept-check">
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
              disabled={!canAccept || saving}
            />
            <span>Li, entendi e aceito o Contrato de Adesão, os Termos de Uso, a Política de Privacidade e a Política de Cookies da BarberPro.</span>
          </label>

          <div className="legal-gate-actions">
            <button type="button" className="legal-secondary-button" onClick={onLogout}>
              Sair
            </button>
            <button
              type="button"
              className="legal-primary-button"
              disabled={!checked || !canAccept || saving}
              onClick={handleAccept}
            >
              <Check size={18} />
              {saving ? 'Registrando...' : 'Li e aceito'}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
function MasterModeBanner({ barbershop, onExit }) {
  return (
    <div className="master-mode-banner" role="status">
      <div>
        <strong>Modo Master IA Dreams</strong>
        <span>Acessando {barbershop?.name || 'cliente selecionado'} para suporte e manutenção.</span>
      </div>
      <button type="button" onClick={onExit}>
        <ArrowLeft size={16} /> Voltar ao painel admin
      </button>
    </div>
  );
}
function Workspace({ session, onLogout, onExitMaster }) {
  const { user } = session;
  const [screen, setScreen] = useState('management');
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [barbershop, setBarbershop] = useState(null);
  const [users, setUsers] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [costs, setCosts] = useState([]);
  const [settingsInitialTab, setSettingsInitialTab] = useState('company');
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [dismissedScheduleRequestIds, setDismissedScheduleRequestIds] = useState([]);
  const notificationStorageKey = `barberpro-notifications-read-${user.barbershopId || user.id}`;
  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(notificationStorageKey) || '[]');
    } catch {
      return [];
    }
  });

  async function loadData() {
    const scopedRequestOptions = user.barbershopId
      ? { params: { barbershopId: user.barbershopId } }
      : undefined;
    const [
      barbershopResponse,
      usersResponse,
      professionalsResponse,
      servicesResponse,
      appointmentsResponse,
      schedulesResponse,
      costsResponse,
    ] = await Promise.all([
      api.get('/barbershop', scopedRequestOptions),
      api.get('/users', scopedRequestOptions),
      api.get('/professionals', scopedRequestOptions),
      api.get('/services', scopedRequestOptions),
      api.get('/appointments', scopedRequestOptions),
      api.get('/schedules', scopedRequestOptions),
      api.get('/costs', scopedRequestOptions),
    ]);

    setBarbershop(barbershopResponse.data);
    setUsers(usersResponse.data);
    setProfessionals(professionalsResponse.data);
    setServices(servicesResponse.data);
    setAppointments(appointmentsResponse.data);
    setSchedules(schedulesResponse.data);
    setCosts(costsResponse.data);

    const sessionProfessionalExists = professionalsResponse.data.some(
      (professional) => professional.id === user.professionalId,
    );
    if (user.role === 'barber' && !sessionProfessionalExists) {
      onLogout();
      return;
    }

    if (user.role === 'owner' && user.professionalId && !sessionProfessionalExists) {
      onLogout();
    }
  }

  useEffect(() => {
    try {
      localStorage.setItem(notificationStorageKey, JSON.stringify(readNotificationIds));
    } catch {
      // Ignora falhas de armazenamento local.
    }
  }, [notificationStorageKey, readNotificationIds]);

  const notifications = useMemo(
    () => buildAppNotifications({ barbershop, appointments, schedules }),
    [barbershop, appointments, schedules],
  );
  const pendingScheduleRequests = useMemo(
    () => schedules
      .filter((schedule) => schedule.status === 'pending' && !dismissedScheduleRequestIds.includes(schedule.id))
      .sort((a, b) => scheduleDateTimeKey(a.startsAt).localeCompare(scheduleDateTimeKey(b.startsAt))),
    [dismissedScheduleRequestIds, schedules],
  );

  function markNotificationsRead(ids) {
    setReadNotificationIds((current) => Array.from(new Set([...current, ...ids])));
  }

  async function answerScheduleRequest(schedule, answer) {
    if (!schedule?.professionalId || !schedule?.startsAt) return;

    const whatsappWindow = schedule.clientContact ? window.open('about:blank', '_blank') : null;
    const accepted = answer === 'accepted';

    if (accepted) {
      await api.post('/schedules', {
        barbershopId: user.barbershopId,
        professionalId: schedule.professionalId,
        startsAt: scheduleDateTimeKey(schedule.startsAt),
        clientName: schedule.clientName || '',
        clientContact: schedule.clientContact || '',
        serviceName: schedule.serviceName || '',
      });
    } else {
      await api.post(`/schedules/${schedule.id}/delete`);
    }

    openWhatsAppMessage(
      schedule.clientContact,
      buildScheduleWhatsAppMessage({
        barbershop,
        draft: schedule,
        startsAt: scheduleDateTimeKey(schedule.startsAt),
        status: accepted ? 'confirmed' : 'rejected',
      }),
      whatsappWindow,
    );

    setDismissedScheduleRequestIds((current) => Array.from(new Set([...current, schedule.id])));
    markNotificationsRead([`schedule-${schedule.id}-${schedule.status}`]);
    await loadData();
  }

  function closeScheduleRequestBox(scheduleId) {
    setDismissedScheduleRequestIds((current) => Array.from(new Set([...current, scheduleId])));
  }
  useEffect(() => {
    activeBarbershopId = user.barbershopId;
    let active = true;

    function refreshData() {
      if (!active) return;
      loadData().catch(() => {
        if (active) onLogout();
      });
    }

    function refreshFromScheduleSignal(event) {
      const signalBarbershopId = event.detail?.barbershopId || event.key?.replace('barberpro-new-schedule-', '');
      if (!signalBarbershopId || signalBarbershopId === user.barbershopId) {
        refreshData();
      }
    }

    refreshData();
    const interval = window.setInterval(refreshData, 12000);
    window.addEventListener('storage', refreshFromScheduleSignal);
    window.addEventListener('barberpro-new-schedule', refreshFromScheduleSignal);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('storage', refreshFromScheduleSignal);
      window.removeEventListener('barberpro-new-schedule', refreshFromScheduleSignal);
      activeBarbershopId = null;
    };
  }, [user.barbershopId]);

  if (!user.masterMode && barbershop && (!barbershop.legalAcceptedAt || barbershop.legalAcceptedVersion !== legalDocumentVersion)) {
    return (
      <LegalAcceptanceScreen
        user={user}
        barbershop={barbershop}
        onLogout={onLogout}
        onAccepted={async (acceptanceDetails) => {
          const response = await api.post('/barbershop/legal-acceptance', {
            accepted: true,
            ...acceptanceDetails,
          });
          setBarbershop(response.data);
          await loadData();
        }}
      />
    );
  }

  return (
    <main
      className="app-shell"
      style={{
        '--panel-color': barbershop?.panelColor || '#ffffff',
        '--text-color': barbershop?.textColor || '#111827',
        '--accent-color': barbershop?.accentColor || '#111827',
      }}
    >
      <AppNavigation
        currentScreen={screen}
        currentSettingsTab={settingsInitialTab}
        settingsMenuOpen={settingsMenuOpen}
        barbershop={barbershop}
        user={user}
        onNavigate={(nextScreen, settingsTab) => {
          if (nextScreen === 'settings') {
            if (settingsTab) {
              setSettingsInitialTab(settingsTab);
              setSettingsMenuOpen(true);
            } else {
              setSettingsInitialTab('company');
              setSettingsMenuOpen((current) => (screen === 'settings' ? !current : true));
            }
            setScreen('settings');
            return;
          }

          setSettingsMenuOpen(false);
          setScreen(nextScreen);
        }}
      />

      <section className="app-content">
        <AppHeader
          onBack={
            screen === 'payments'
              ? null
              : () => setScreen(screen === 'closing' ? 'management' : 'payments')
          }
          onLogout={onLogout}
          notifications={notifications}
          readNotificationIds={readNotificationIds}
          onMarkNotificationsRead={markNotificationsRead}
          onNavigate={setScreen}
        />

        {user.masterMode && (
          <MasterModeBanner
            barbershop={barbershop}
            onExit={onExitMaster || onLogout}
          />
        )}

        {barbershop?.bookingConfirmationMode !== 'automatic' && pendingScheduleRequests.length > 0 && (
          <ScheduleRequestBox
            schedule={pendingScheduleRequests[0]}
            barbershop={barbershop}
            onAccept={() => answerScheduleRequest(pendingScheduleRequests[0], 'accepted')}
            onReject={() => answerScheduleRequest(pendingScheduleRequests[0], 'rejected')}
            onClose={() => closeScheduleRequestBox(pendingScheduleRequests[0].id)}
          />
        )}

        {screen === 'payments' && (
          <PaymentsScreenV2
            user={user}
            barbershop={barbershop}
            professionals={professionals}
            services={services}
            onSaved={loadData}
          />
        )}

        {screen === 'schedule' && (
          <ScheduleScreenV2
            professionals={professionals}
            services={services}
            schedules={schedules}
            barbershop={barbershop}
            onSaved={loadData}
          />
        )}

        {screen === 'management' && (
          <>
            <ManagementScreen
              user={user}
              barbershop={barbershop}
              professionals={professionals}
              users={users}
              appointments={appointments}
              schedules={schedules}
              costs={costs}
              onSaved={loadData}
              onOpenClosing={() => setScreen('closing')}
            />
          </>
        )}

        {screen === 'closing' && (
          <ClosingScreen
            appointments={appointments}
            professionals={professionals}
            costs={costs}
            onBack={() => setScreen('management')}
          />
        )}

        {screen === 'inventory' && <ComingSoonScreen title="Estoque" />}

        {screen === 'settings' && (
          <div className="settings-screen-shell">
            <PageTitle title="Configurações" />
            <SettingsScreen
              user={user}
              barbershop={barbershop}
              users={users}
              professionals={professionals}
              services={services}
              costs={costs}
              initialTab={settingsInitialTab}
              onSaved={loadData}
            />
          </div>
        )}
      </section>
    </main>
  );
}

function ScheduleRequestBox({ schedule, barbershop, onAccept, onReject, onClose }) {
  if (!schedule) return null;

  const key = scheduleDateTimeKey(schedule.startsAt);
  const [date, time] = key.split('T');

  return (
    <div className="schedule-request-overlay" role="dialog" aria-modal="true" aria-label="Novo pedido de agendamento">
      <section className="schedule-request-card">
        <button type="button" className="schedule-request-close" onClick={onClose} aria-label="Fechar pedido">
          <X size={18} />
        </button>
        <span className="schedule-request-kicker">Novo pedido de agendamento</span>
        <h2>{schedule.clientName || 'Cliente'}</h2>
        <div className="schedule-request-details">
          <span><CalendarClock size={16} /> {formatDate(date)} as {time}</span>
          <span><Scissors size={16} /> {schedule.serviceName || 'Servico'}</span>
          <span><UserRound size={16} /> {schedule.professionalName || 'Profissional'}</span>
          <span><Phone size={16} /> {schedule.clientContact || 'Contato nao informado'}</span>
          <span><Store size={16} /> {barbershop?.name || 'Barbearia'}</span>
        </div>
        <div className="schedule-request-actions">
          <button type="button" className="schedule-request-reject" onClick={onReject}>
            <X size={17} /> Recusar
          </button>
          <button type="button" className="schedule-request-accept" onClick={onAccept}>
            <Check size={17} /> Aceitar
          </button>
        </div>
      </section>
    </div>
  );
}
function PaymentsScreenV2({ user, barbershop, professionals, services, onSaved }) {
  const canOwnerChoose = (user.role === 'owner' || user.role === 'admin') && professionals.length > 1;
  const firstProfessionalId = professionals[0]?.id || '';
  const userProfessionalExists = professionals.some((professional) => professional.id === user.professionalId);
  const defaultProfessionalId =
    user.role === 'barber'
      ? user.professionalId
      : userProfessionalExists
        ? user.professionalId
        : firstProfessionalId;
  const [professionalId, setProfessionalId] = useState(defaultProfessionalId);
  const [serviceId, setServiceId] = useState('');
  const [customServiceName, setCustomServiceName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const currentExists = professionals.some((professional) => professional.id === professionalId);
    if ((!professionalId || !currentExists) && defaultProfessionalId) {
      setProfessionalId(defaultProfessionalId);
    }
  }, [defaultProfessionalId, professionalId, professionals]);

  useEffect(() => {
    const settings = normalizePaymentSettings(barbershop?.paymentSettings);
    if (!settings[paymentMethod]?.enabled) {
      const firstEnabled = paymentMethodOptions.find((method) => settings[method.value]?.enabled);
      setPaymentMethod(firstEnabled?.value || 'pix');
    }
  }, [barbershop, paymentMethod]);

  const paymentSettings = normalizePaymentSettings(barbershop?.paymentSettings);
  const methods = paymentMethodOptions
    .filter((method) => paymentSettings[method.value]?.enabled)
    .map((method) => ({
      ...method,
      feePercent: Number(paymentSettings[method.value]?.feePercent || 0),
      icon: paymentMethodIcon(method.value, 34),
    }));
  const selectedPaymentSetting = paymentSettings[paymentMethod] || defaultPaymentSettings[paymentMethod];
  const selectedService = services.find((service) => service.id === serviceId);
  const selectedProfessional = professionals.find((professional) => professional.id === professionalId);
  const isOther = serviceId === 'other';
  const amountCents = isOther
    ? Math.round(Number(customPrice || 0) * 100)
    : selectedService?.priceCents || 0;
  const paymentFeeCents = Math.round((amountCents * Number(selectedPaymentSetting?.feePercent || 0)) / 100);
  const chargeProfessionalId = professionalId || user.professionalId || firstProfessionalId || '';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!serviceId) {
      setError('Selecione um serviço.');
      return;
    }

    if (amountCents <= 0) {
      setError('Informe um valor válido.');
      return;
    }

    const response = await api.post('/appointments', {
      barbershopId: user.barbershopId,
      professionalId: chargeProfessionalId,
      serviceId,
      serviceName: isOther ? customServiceName || 'Outro' : undefined,
      totalCents: amountCents,
      paymentMethod,
      businessDate: today(),
    });

    if (response.data.error) {
      setError(response.data.error);
      return;
    }

    setServiceId('');
    setCustomServiceName('');
    setCustomPrice('');
    setSaved(true);
    await onSaved();
    window.setTimeout(() => setSaved(false), 1800);
  }


  return (
    <div className="barberpro-payments">
      <AppPageHeader
        className="payments-heading"
        title="Registrar atendimento"
        subtitle="Selecione o serviço e a forma de pagamento."
      />

      <form className="payments-form" onSubmit={handleSubmit}>
        <div className="payments-main-column">
          <section className="payments-card payments-service-card">
            <div className="payments-card-title">
              <h2>1. Serviço</h2>
              <p>Selecione o serviço</p>
            </div>

            {canOwnerChoose && (
              <label className="payments-select-field">
                <span>Profissional</span>
                <div>
                  <UserRound size={22} />
                  <select
                    value={professionalId}
                    onChange={(event) => setProfessionalId(event.target.value)}
                    required
                  >
                    <option value="">Selecione o profissional</option>
                    {professionals.map((professional) => (
                      <option key={professional.id} value={professional.id}>
                        {professional.name}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            )}

            <label className="payments-select-field">
              <span>Serviço</span>
              <div>
                <Scissors size={22} />
                <select
                  value={serviceId}
                  onChange={(event) => setServiceId(event.target.value)}
                  required
                >
                  <option value="">Selecione o serviço</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} - {money(service.priceCents)}
                    </option>
                  ))}
                  <option value="other">Outro</option>
                </select>
              </div>
            </label>

            {isOther && (
              <div className="payments-custom-grid">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={customPrice}
                  placeholder="Valor livre"
                  onChange={(event) => setCustomPrice(event.target.value)}
                  required
                />
                <input
                  value={customServiceName}
                  placeholder="Descrição"
                  onChange={(event) => setCustomServiceName(event.target.value)}
                />
              </div>
            )}
          </section>

          <section className="payments-card payments-method-card">
            <div className="payments-card-title">
              <h2>2. Forma de pagamento</h2>
              <p>Escolha a forma de pagamento</p>
            </div>

            <div className="payments-method-grid">
              {methods.map((method) => (
                <button
                  key={method.value}
                  type="button"
                  className={paymentMethod === method.value ? 'active' : ''}
                  onClick={() => setPaymentMethod(method.value)}
                >
                  {paymentMethod === method.value && (
                    <span className="method-check"><Check size={18} /></span>
                  )}
                  {method.icon}
                  <strong>{method.title}</strong>
                  <small>{method.description}</small>
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="payments-summary-card">
          <h2>Resumo do atendimento</h2>
          <div>
            <span>Serviço</span>
            <strong>{isOther ? customServiceName || 'Outro' : selectedService?.name || '-'}</strong>
          </div>
          <div>
            <span>Profissional</span>
            <strong>{selectedProfessional?.name || user.name || '-'}</strong>
          </div>
          <div className="payments-total">
            <span>Total</span>
            <strong>{amountCents ? money(amountCents) : 'R$ 0,00'}</strong>
          </div>
          {paymentFeeCents > 0 && (
            <div className="payments-fee-note">
              <span>Taxa do método</span>
              <strong>- {money(paymentFeeCents)}</strong>
            </div>
          )}

          {error && <div className="payments-error">{error}</div>}
          {saved && <div className="payments-success">Atendimento salvo</div>}

          <button className="payments-charge-button" disabled={!amountCents}>
            <Check size={22} />
            Cobrar atendimento
          </button>
        </section>
      </form>
    </div>
  );
}

function ComingSoonScreen({ title }) {
  return (
    <div className="coming-soon-screen">
      <PageTitle title={title} />
      <section className="coming-soon-card">
        <div>
          <Lock size={32} />
        </div>
        <h2>Em breve</h2>
        <p>Area em desenvolvimento.</p>
      </section>
    </div>
  );
}
function ScheduleScreenV2({ professionals, services = [], schedules, barbershop, onSaved }) {
  const [selectedDate, setSelectedDate] = useState(today());
  const [professionalId, setProfessionalId] = useState(professionals[0]?.id || '');
  const [viewMode, setViewMode] = useState('day');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [drafts, setDrafts] = useState({});
  const [editingSlot, setEditingSlot] = useState('');
  const [openCancelSlot, setOpenCancelSlot] = useState('');
  const [canceledCounts, setCanceledCounts] = useState({});
  const [customServiceSlots, setCustomServiceSlots] = useState({});
  const selectedDateObj = new Date(`${selectedDate}T12:00:00`);
  const weekDays = scheduleWeekDays(selectedDate);
  const selectedProfessional = professionals.find((item) => item.id === professionalId);
  const scheduleSlots = useMemo(() => businessSlots(barbershop, selectedDate), [barbershop, selectedDate]);

  useEffect(() => {
    const currentExists = professionals.some((professional) => professional.id === professionalId);
    if ((!professionalId || !currentExists) && professionals[0]?.id) {
      setProfessionalId(professionals[0].id);
    }
  }, [professionalId, professionals]);

  useEffect(() => {
    const nextDrafts = {};
    for (const slot of scheduleSlots) {
      const startsAt = `${selectedDate}T${slot}`;
      const schedule = schedules.find(
        (item) =>
          item.professionalId === professionalId &&
          scheduleDateTimeKey(item.startsAt) === startsAt,
      );
      nextDrafts[startsAt] = {
        clientName: schedule?.clientName || '',
        clientContact: schedule?.clientContact || '',
        serviceName: schedule?.serviceName || '',
        status: schedule?.status || '',
      };
    }
    setDrafts(nextDrafts);
  }, [professionalId, scheduleSlots, schedules, selectedDate]);

  function updateDraft(startsAt, field, value) {
    setDrafts((current) => ({
      ...current,
      [startsAt]: {
        ...current[startsAt],
        [field]: value,
      },
    }));
  }

  async function saveLine(startsAt, draftOverride) {
    if (!professionalId) return;

    const draft = draftOverride || drafts[startsAt] || {};
    await api.post('/schedules', {
      professionalId,
      startsAt,
      clientName: draft.clientName || '',
      clientContact: draft.clientContact || '',
      serviceName: draft.serviceName || '',
    });
    await onSaved();
  }

  async function confirmLine(startsAt) {
    if (!professionalId) return;

    const draft = drafts[startsAt] || {};
    const whatsappWindow = draft.clientContact ? window.open('about:blank', '_blank') : null;

    await api.post('/schedules', {
      professionalId,
      startsAt,
      clientName: draft.clientName || '',
      clientContact: draft.clientContact || '',
      serviceName: draft.serviceName || '',
    });
    openWhatsAppMessage(
      draft.clientContact,
      buildScheduleWhatsAppMessage({ barbershop, draft, startsAt, accepted: true }),
      whatsappWindow,
    );
    await onSaved();
  }

  async function cancelLine(startsAt) {
    if (!professionalId) return;

    const draft = drafts[startsAt] || {};
    const shouldNotifyCancel = Boolean(draft.clientContact && (draft.clientName || draft.serviceName));
    const whatsappWindow = shouldNotifyCancel ? window.open('about:blank', '_blank') : null;

    await api.post('/schedules', {
      professionalId,
      startsAt,
      clientName: '',
      clientContact: '',
      serviceName: '',
    });

    if (shouldNotifyCancel) {
      openWhatsAppMessage(
        draft.clientContact,
        buildScheduleWhatsAppMessage({
          barbershop,
          draft,
          startsAt,
          status: draft.status === 'pending' ? 'rejected' : 'canceled',
        }),
        whatsappWindow,
      );
    }

    setDrafts((current) => ({
      ...current,
      [startsAt]: {
        clientName: '',
        clientContact: '',
        serviceName: '',
      },
    }));
    setCanceledCounts((current) => ({
      ...current,
      [`${professionalId}-${selectedDate}`]: (current[`${professionalId}-${selectedDate}`] || 0) + 1,
    }));
    setOpenCancelSlot('');
    setEditingSlot('');
    await onSaved();
  }
  function moveDate(days) {
    const next = new Date(`${selectedDate}T12:00:00`);
    next.setDate(next.getDate() + days);
    setSelectedDate(toInputDate(next));
  }

  function schedulesForDate(date) {
    return schedules
      .filter((item) => item.professionalId === professionalId)
      .filter((item) => scheduleDateTimeKey(item.startsAt).startsWith(date))
      .sort((a, b) => scheduleDateTimeKey(a.startsAt).localeCompare(scheduleDateTimeKey(b.startsAt)));
  }

  const listSchedules = schedules
    .filter((item) => item.professionalId === professionalId)
    .filter((item) => scheduleDateTimeKey(item.startsAt).slice(0, 10) >= selectedDate)
    .sort((a, b) => scheduleDateTimeKey(a.startsAt).localeCompare(scheduleDateTimeKey(b.startsAt)))
    .slice(0, 12);
  const serviceOptions = Array.from(
    new Set(
      [
        ...services.map((service) => service.name),
        ...schedules
          .filter((item) => item.professionalId === professionalId)
          .map((item) => item.serviceName),
      ].filter(Boolean),
    ),
  );
  const scheduledSlots = Object.values(drafts).filter((draft) =>
    Boolean(draft.clientName || draft.clientContact || draft.serviceName),
  );
  const pendingSlotsCount = scheduledSlots.filter((draft) => draft.status === 'pending').length;
  const confirmedSlotsCount = scheduledSlots.filter((draft) => draft.status !== 'pending').length;
  const openSlotsCount = Math.max(scheduleSlots.length - scheduledSlots.length, 0);
  const canceledKey = professionalId + '-' + selectedDate;
  const canceledCount = canceledCounts[canceledKey] || 0;

  return (
    <div className="barberpro-schedule">
      <header className="schedule-hero">
        <AppPageHeader
          className="schedule-title-row"
          title="Agendamentos"
          subtitle="Gerencie os agendamentos da sua barbearia."
          action={(
            <button type="button" className="new-schedule-button">
              <Plus size={18} />
              Novo agendamento
            </button>
          )}
        />
      </header>

      <section className="schedule-workspace">
        <div className="schedule-main-panel">
          <div className="schedule-tabs">
            <button className={viewMode === 'day' ? 'active' : ''} type="button" onClick={() => setViewMode('day')}>
              <CalendarClock size={19} />
              Dia
            </button>
            <button className={viewMode === 'week' ? 'active' : ''} type="button" onClick={() => setViewMode('week')}>
              <CalendarClock size={19} />
              Semana
            </button>
            <button className={viewMode === 'month' ? 'active' : ''} type="button" onClick={() => setViewMode('month')}>
              <CalendarClock size={19} />
              Mês
            </button>
            <button className={viewMode === 'list' ? 'active' : ''} type="button" onClick={() => setViewMode('list')}>
              <SlidersHorizontal size={19} />
              Lista
            </button>
          </div>

          <div className="schedule-date-nav">
            <button type="button" onClick={() => moveDate(-1)} aria-label="Dia anterior">
              <ArrowLeft size={20} />
            </button>
            <label className="schedule-date-picker" aria-label="Selecionar data">
              <CalendarClock size={19} />
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
              />
            </label>
            <div>
              <strong>{formatLongDate(selectedDateObj)}</strong>
              <span>{capitalize(weekdayFullLabel(selectedDateObj))}</span>
            </div>
            <DropdownSelect
              className="schedule-professional-picker icon-only-dropdown"
              value={professionalId}
              options={professionals.map((professional) => ({
                value: professional.id,
                label: professional.name,
                color: professional.color || '#111827',
              }))}
              onChange={setProfessionalId}
              ariaLabel="Selecionar profissional"
            />
            <button type="button" onClick={() => moveDate(1)} aria-label="Próximo dia">
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="schedule-week-strip">
            {weekDays.map((day) => (
              <button
                key={day.date}
                type="button"
                className={day.date === selectedDate ? 'active' : ''}
                onClick={() => setSelectedDate(day.date)}
              >
                <span>{day.weekday}</span>
                <strong>{day.day}</strong>
              </button>
            ))}
          </div>

          {viewMode === 'day' && <section className="schedule-timeline">
            {scheduleSlots.map((slot, index) => {
              const startsAt = `${selectedDate}T${slot}`;
              const draft = drafts[startsAt] || {};
              const reservedInterval = getBlockedIntervalForSlot(`${startsAt}:00`, barbershop);
              const isReserved = Boolean(reservedInterval);
              const isClosed = Boolean(
                draft.clientName || draft.clientContact || draft.serviceName,
              );
              const isEditing = !isReserved && editingSlot === startsAt;
              const isPending = draft.status === 'pending';
              const statusClass = isReserved ? 'reserved' : isClosed ? (isPending ? 'pending' : 'confirmed') : 'open';
              const hiddenByStatus =
                (statusFilter === 'open' && (isClosed || isReserved)) ||
                (statusFilter === 'scheduled' && (!isClosed || isReserved));
              const hiddenByService =
                serviceFilter !== 'all' &&
                (!isClosed || draft.serviceName !== serviceFilter);
              if (hiddenByStatus || hiddenByService) return null;

              const isCustomService = Boolean(customServiceSlots[startsAt]) || Boolean(draft.serviceName && !serviceOptions.includes(draft.serviceName));
              const serviceSelectValue = isCustomService ? 'other' : draft.serviceName || '';

              return (
                <div className="schedule-time-row" key={startsAt}>
                  <time>{slot}</time>
                  <article className={`schedule-appointment-card ${statusClass}`}>
                    {isClosed ? (
                      <div className="schedule-avatar">
                        {initials(draft.clientName || selectedProfessional?.name || 'BP')}
                      </div>
                    ) : (
                      <div className={`schedule-avatar schedule-avatar-open ${isReserved ? 'reserved' : ''}`}>
                        <CalendarClock size={22} />
                      </div>
                    )}
                    <div className={`schedule-card-grid ${!isClosed && !isEditing ? 'available' : ''} ${isEditing ? 'editing' : ''} ${isClosed ? 'closed' : 'open-slot'} ${isReserved ? 'reserved' : ''}`}>
                      {isReserved ? (
                        <div className="schedule-available-label reserved">
                          <strong>Horário reservado</strong>
                          <small>{reservedInterval?.note || 'Intervalo ocupado'}</small>
                        </div>
                      ) : !isClosed && !isEditing ? (
                        <div className="schedule-available-label">Horário disponível</div>
                      ) : isPending ? (
                        <>
                          <div className="schedule-name-column schedule-readonly-column">
                            <strong>{draft.clientName || 'Cliente'}</strong>
                            <small>{draft.serviceName || 'Serviço'}</small>
                          </div>
                          <div className="schedule-contact-field schedule-readonly-contact">
                            {draft.clientContact || 'Contato'}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="schedule-name-column">
                            <input
                              value={draft.clientName || ''}
                              onChange={(event) => updateDraft(startsAt, 'clientName', event.target.value)}
                              onBlur={(event) =>
                                saveLine(startsAt, { ...drafts[startsAt], clientName: event.target.value })
                              }
                              placeholder="Nome do cliente"
                              aria-label={`Cliente ${slot}`}
                            />
                            <select
                              className="schedule-service-select"
                              value={serviceSelectValue}
                              onChange={(event) => {
                                const nextService = event.target.value;
                                if (nextService === 'other') {
                                  setCustomServiceSlots((current) => ({
                                    ...current,
                                    [startsAt]: true,
                                  }));
                                  updateDraft(startsAt, 'serviceName', '');
                                  return;
                                }

                                setCustomServiceSlots((current) => ({
                                  ...current,
                                  [startsAt]: false,
                                }));
                                updateDraft(startsAt, 'serviceName', nextService);
                                if (nextService) {
                                  saveLine(startsAt, { ...drafts[startsAt], serviceName: nextService });
                                }
                              }}
                              aria-label={`Serviço ${slot}`}
                            >
                              <option value="">Serviço</option>
                              {serviceOptions.map((serviceName) => (
                                <option key={serviceName} value={serviceName}>{serviceName}</option>
                              ))}
                              <option value="other">Outro</option>
                            </select>
                            {isCustomService && (
                              <input
                                value={draft.serviceName || ''}
                                onChange={(event) => updateDraft(startsAt, 'serviceName', event.target.value)}
                                onBlur={(event) =>
                                  saveLine(startsAt, { ...drafts[startsAt], serviceName: event.target.value })
                                }
                                placeholder="Digite o serviço"
                                aria-label={`Outro serviço ${slot}`}
                              />
                            )}
                          </div>
                          <input
                            className="schedule-contact-field"
                            value={draft.clientContact || ''}
                            onChange={(event) => updateDraft(startsAt, 'clientContact', event.target.value)}
                            onBlur={(event) =>
                              saveLine(startsAt, { ...drafts[startsAt], clientContact: event.target.value })
                            }
                            placeholder="Contato"
                            aria-label={`Contato ${slot}`}
                          />
                        </>
                      )}
                      <span
                        className={`schedule-status-dot ${statusClass}`}
                        title={isReserved ? 'Reservado' : isPending ? 'Pendente' : isClosed ? 'Confirmado' : 'Aberto'}
                      >
                        <i />
                        {isReserved ? 'Reservado' : isPending ? 'Pendente' : isClosed ? 'Confirmado' : 'Aberto'}
                      </span>
                      <div className="schedule-action-cell">
                        {isReserved ? null : isPending ? (
                          <div className="schedule-pending-actions">
                            <button
                              type="button"
                              className="schedule-confirm-action"
                              onClick={() => confirmLine(startsAt)}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="schedule-reject-action"
                              onClick={() => cancelLine(startsAt)}
                              aria-label="Cancelar solicitação"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : isClosed ? (
                          <div className="schedule-cancel-menu-wrap">
                            <button
                              type="button"
                              className="schedule-more"
                              aria-label="Mais opções"
                              onClick={() => setOpenCancelSlot(openCancelSlot === startsAt ? '' : startsAt)}
                            >
                              <MoreVertical size={20} />
                            </button>
                            {openCancelSlot === startsAt && (
                              <button
                                type="button"
                                className="schedule-cancel-action"
                                onClick={() => cancelLine(startsAt)}
                              >
                                Cancelar
                              </button>
                            )}
                          </div>
                        ) : isEditing ? null : (
                          <button
                            type="button"
                            className="schedule-inline-action"
                            onClick={() => {
                              setEditingSlot(startsAt);
                              window.setTimeout(() => {
                                const input = document.querySelector(`[aria-label="Cliente ${slot}"]`);
                                input?.focus();
                              }, 0);
                            }}
                          >
                            Agendar
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </section>}

          {viewMode === 'week' && (
            <section className="schedule-week-view">
              {weekDays.map((day) => {
                const daySchedules = schedulesForDate(day.date);
                return (
                  <button
                    type="button"
                    key={day.date}
                    className={day.date === selectedDate ? 'active' : ''}
                    onClick={() => {
                      setSelectedDate(day.date);
                      setViewMode('day');
                    }}
                  >
                    <span>{day.weekday}</span>
                    <strong>{day.day}</strong>
                    <small>{daySchedules.length} agenda{daySchedules.length === 1 ? '' : 's'}</small>
                    <div>
                      {daySchedules.slice(0, 3).map((item) => (
                        <i key={item.id || item.startsAt}>{item.clientName || 'Reservado'}</i>
                      ))}
                    </div>
                  </button>
                );
              })}
            </section>
          )}

          {viewMode === 'month' && (
            <section className="schedule-month-view">
              {monthCalendarDays(selectedDate).map((day) => {
                const daySchedules = schedulesForDate(day.date);
                return (
                  <button
                    type="button"
                    key={day.date}
                    className={`${day.currentMonth ? '' : 'muted'} ${day.date === selectedDate ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedDate(day.date);
                      setViewMode('day');
                    }}
                  >
                    <span>{day.day}</span>
                    {daySchedules.length > 0 && <em>{daySchedules.length}</em>}
                  </button>
                );
              })}
            </section>
          )}

          {viewMode === 'list' && (
            <section className="schedule-list-view">
              {listSchedules.length === 0 && <p>Nenhum agendamento encontrado.</p>}
              {listSchedules.map((item) => {
                const key = scheduleDateTimeKey(item.startsAt);
                return (
                  <article key={item.id || key}>
                    <time>{formatDate(key.slice(0, 10))} às {key.slice(11, 16)}</time>
                    <strong>{item.clientName || 'Cliente sem nome'}</strong>
                    <span>{item.serviceName || 'Serviço não informado'}</span>
                  </article>
                );
              })}
            </section>
          )}
        </div>

        <aside className="schedule-side-panel">
          <h3>Resumo do dia</h3>
          <div className="schedule-summary-grid">
            <article>
              <CalendarClock size={24} />
              <strong>{confirmedSlotsCount}</strong>
              <span>Agendamentos</span>
              <small><i className="green" />Confirmados</small>
            </article>
            <article>
              <CalendarClock size={24} />
              <strong>{pendingSlotsCount}</strong>
              <span>Pendentes</span>
              <small><i className="blue" />Aguardando confirmação</small>
            </article>
            <article>
              <UserRound size={24} />
              <strong>{canceledCount}</strong>
              <span>Cancelados</span>
              <small><i className="red" />Cancelados</small>
            </article>
            <article>
              <BarChart3 size={24} />
              <strong>R$ 0,00</strong>
              <span>Faturamento do dia</span>
            </article>
          </div>

          <div className="schedule-quick-filters">
            <h3>Filtros rápidos</h3>
            <label>
              <span>Profissional</span>
              <DropdownSelect
                value={professionalId}
                options={professionals.map((professional) => ({
                  value: professional.id,
                  label: professional.name,
                  color: professional.color || '#111827',
                }))}
                onChange={setProfessionalId}
                ariaLabel="Filtrar profissional"
              />
            </label>
            <label>
              <span>Serviço</span>
              <DropdownSelect
                value={serviceFilter}
                options={[
                  { value: 'all', label: 'Todos' },
                  ...serviceOptions.map((service) => ({ value: service, label: service })),
                ]}
                onChange={setServiceFilter}
                ariaLabel="Filtrar serviço"
              />
            </label>
            <label>
              <span>Status</span>
              <DropdownSelect
                value={statusFilter}
                options={[
                  { value: 'all', label: 'Todos' },
                  { value: 'scheduled', label: 'Confirmados' },
                  { value: 'open', label: 'Abertos' },
                ]}
                onChange={setStatusFilter}
                ariaLabel="Filtrar status"
              />
            </label>
            <button
              type="button"
              className="schedule-clear-filters"
              onClick={() => {
                setServiceFilter('all');
                setStatusFilter('all');
              }}
            >
              Limpar filtros
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}

function ManagementScreen({
  user,
  barbershop,
  professionals,
  users = [],
  appointments,
  schedules,
  costs,
  onSaved,
  onOpenClosing,
}) {
  const [chartMode, setChartMode] = useState('week');
  const [selectedDate, setSelectedDate] = useState(today());
  const [startDate, setStartDate] = useState(monthStart());
  const [endDate, setEndDate] = useState(today());
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [showPeriodPicker, setShowPeriodPicker] = useState(false);
  const [scopeProfessionalId, setScopeProfessionalId] = useState('all');
  const [summaryMonth, setSummaryMonth] = useState(localMonthKey(new Date()));
  const canManageFinancials = user.role === 'owner' || user.role === 'admin' || user.masterMode;

  const scopedAppointments = useMemo(() => {
    if (!canManageFinancials) {
      return appointments.filter((item) => item.professionalId === user.professionalId);
    }

    if (scopeProfessionalId === 'all') {
      return appointments;
    }

    return appointments.filter((item) => item.professionalId === scopeProfessionalId);
  }, [appointments, canManageFinancials, scopeProfessionalId, user]);

  const dayAppointments = scopedAppointments
    .filter((appointment) => appointmentDateKey(appointment) === selectedDate)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const periodAppointments = scopedAppointments.filter((appointment) =>
    isDateInRange(appointmentDateKey(appointment), startDate, endDate),
  );
  const chartItems = buildChartItems(scopedAppointments, chartMode, professionals);
  const dayReport = buildReport(dayAppointments);
  const periodReport = buildReport(periodAppointments);
  const scopeOptions = [
    { value: 'all', label: barbershop?.name || 'Barbearia' },
    ...professionals.map((professional) => ({
      value: professional.id,
      label: professional.name,
      color: professional.color || '#111827',
    })),
  ];
  const summaryMonthOptions = Array.from(
    new Set([
      localMonthKey(new Date()),
      ...scopedAppointments.map((appointment) => localMonthKey(appointmentDateKey(appointment))),
      ...schedules.map((schedule) => scheduleDateTimeKey(schedule.startsAt).slice(0, 7)),
    ]),
  )
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a));
  const currentMonth = summaryMonth;
  const previousMonth = previousMonthKey(currentMonth);
  const summaryComparison = getComparableMonthPeriod(currentMonth);
  const scopedSchedules = schedules.filter((schedule) => {
    if (!canManageFinancials) {
      return schedule.professionalId === user.professionalId;
    }

    if (scopeProfessionalId === 'all') {
      return true;
    }

    return schedule.professionalId === scopeProfessionalId;
  });
  const currentMonthAppointments = scopedAppointments.filter(
    (appointment) => localMonthKey(appointmentDateKey(appointment)) === currentMonth,
  );
  const previousMonthAppointments = scopedAppointments.filter(
    (appointment) => localMonthKey(appointmentDateKey(appointment)) === previousMonth,
  );
  const currentComparisonAppointments = currentMonthAppointments.filter(
    (appointment) => appointmentDateKey(appointment) <= summaryComparison.currentEndDate,
  );
  const previousComparisonAppointments = previousMonthAppointments.filter(
    (appointment) => appointmentDateKey(appointment) <= summaryComparison.previousEndDate,
  );
  const currentMonthSchedules = scopedSchedules.filter(
    (schedule) => scheduleDateTimeKey(schedule.startsAt).slice(0, 7) === currentMonth,
  );
  const previousMonthSchedules = scopedSchedules.filter(
    (schedule) => scheduleDateTimeKey(schedule.startsAt).slice(0, 7) === previousMonth,
  );
  const currentComparisonSchedules = currentMonthSchedules.filter(
    (schedule) => scheduleDateTimeKey(schedule.startsAt).slice(0, 10) <= summaryComparison.currentEndDate,
  );
  const previousComparisonSchedules = previousMonthSchedules.filter(
    (schedule) => scheduleDateTimeKey(schedule.startsAt).slice(0, 10) <= summaryComparison.previousEndDate,
  );
  const currentRevenueCents = currentMonthAppointments.reduce(
    (sum, appointment) => sum + appointment.totalCents,
    0,
  );
  const previousRevenueCents = previousMonthAppointments.reduce(
    (sum, appointment) => sum + appointment.totalCents,
    0,
  );
  const currentTicketCents = currentMonthAppointments.length
    ? Math.round(currentRevenueCents / currentMonthAppointments.length)
    : 0;
  const previousTicketCents = previousMonthAppointments.length
    ? Math.round(previousRevenueCents / previousMonthAppointments.length)
    : 0;
  const currentComparisonRevenueCents = currentComparisonAppointments.reduce(
    (sum, appointment) => sum + appointment.totalCents,
    0,
  );
  const previousComparisonRevenueCents = previousComparisonAppointments.reduce(
    (sum, appointment) => sum + appointment.totalCents,
    0,
  );
  const currentComparisonTicketCents = currentComparisonAppointments.length
    ? Math.round(currentComparisonRevenueCents / currentComparisonAppointments.length)
    : 0;
  const previousComparisonTicketCents = previousComparisonAppointments.length
    ? Math.round(previousComparisonRevenueCents / previousComparisonAppointments.length)
    : 0;
  const summaryItems = [
    {
      label: 'Agendamentos',
      value: currentMonthSchedules.length,
      trend: percentageTrend(currentComparisonSchedules.length, previousComparisonSchedules.length),
      icon: <CalendarClock size={24} />,
    },
    {
      label: 'Atendimentos',
      value: currentMonthAppointments.length,
      trend: percentageTrend(currentComparisonAppointments.length, previousComparisonAppointments.length),
      icon: <Users size={24} />,
    },
    {
      label: 'Faturamento',
      value: money(currentRevenueCents),
      trend: percentageTrend(currentComparisonRevenueCents, previousComparisonRevenueCents),
      icon: <CircleDollarSign size={24} />,
    },
    {
      label: 'Ticket Médio',
      value: money(currentTicketCents),
      trend: percentageTrend(currentComparisonTicketCents, previousComparisonTicketCents),
      icon: <BarChart3 size={24} />,
    },
  ];
  const serviceDistributionItems = buildServiceDistribution(currentMonthAppointments);
  const paymentDistributionItems = buildPaymentDistribution(currentMonthAppointments);

  return (
    <div className="screen-column management-screen">
      <div className="management-top-row">
        <ManagementGreeting user={user} users={users} />

        {canManageFinancials && (
          <DropdownSelect
            className="scope-control"
            value={scopeProfessionalId}
            options={scopeOptions}
            onChange={setScopeProfessionalId}
            ariaLabel="Selecionar barbearia ou funcionário"
          />
        )}
      </div>

      <section className="management-summary-section">
        <div className="management-summary-header">
          <h2>Resumo geral</h2>
          <DropdownSelect
            className="period-dropdown"
            value={summaryMonth}
            options={summaryMonthOptions.map((month) => ({
              value: month,
              label: month === localMonthKey(new Date()) ? 'Este mês' : formatMonthLabel(month),
            }))}
            onChange={setSummaryMonth}
            ariaLabel="Selecionar mês"
          />
        </div>
        <div className="management-summary-card">
          {summaryItems.map((item) => (
            <article key={item.label}>
              <div className="summary-icon">{item.icon}</div>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <small className={`summary-trend ${item.trend.direction}`}>
                {formatTrendLabel(item.trend)}
              </small>
            </article>
          ))}
        </div>
      </section>

      <section className="finance-charts-grid">
        <section className="performance-section">
          <h2>Desempenho</h2>
          <RevenueChart items={chartItems} mode={chartMode} onModeChange={setChartMode} />
        </section>
        <FinanceDistributionCarousel
          serviceItems={serviceDistributionItems}
          serviceTotal={currentMonthAppointments.length}
          paymentItems={paymentDistributionItems}
        />
      </section>

      {canManageFinancials && (
        <div className="finance-actions">
          <CostsAccordion costs={costs} onSaved={onSaved} />
          <button className="closing-button" onClick={onOpenClosing}>
            <ReceiptText size={18} />
            Fechamento de caixa
          </button>
        </div>
      )}

      <div className="reports-grid">
        <ReportCard
          title="Dia"
          report={dayReport}
          action={
            <button className="icon-action" onClick={() => setShowDayPicker(!showDayPicker)}>
              <SlidersHorizontal size={18} />
            </button>
          }
        >
          {showDayPicker && (
            <input
              className="date-input"
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          )}
        </ReportCard>

        <ReportCard
          title="Periodo"
          report={periodReport}
          action={
            <button
              className="icon-action"
              onClick={() => setShowPeriodPicker(!showPeriodPicker)}
            >
              <SlidersHorizontal size={18} />
            </button>
          }
        >
          {showPeriodPicker && (
            <div className="period-inputs">
              <input
                type="date"
                value={startDate}
                onChange={(event) => {
                  const next = limitRangeStart(event.target.value, endDate);
                  setStartDate(next);
                }}
              />
              <input
                type="date"
                value={endDate}
                onChange={(event) => {
                  const next = limitRangeEnd(startDate, event.target.value);
                  setEndDate(next);
                }}
              />
            </div>
          )}
        </ReportCard>
      </div>

      <section className="panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">{formatDate(selectedDate)}</p>
            <h2>Atendimentos do dia</h2>
          </div>
        </div>
        <AppointmentList appointments={dayAppointments} onDeleted={onSaved} />
      </section>
    </div>
  );
}

function RevenueChart({ items, mode, onModeChange }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const dragStartX = useRef(null);
  const maxRevenueCents = Math.max(...items.map((item) => item.revenueCents), 0);
  const maxValue = getRevenueChartMaxCents(maxRevenueCents);
  const totalCents = items.reduce((sum, item) => sum + item.revenueCents, 0);
  const width = 640;
  const height = 230;
  const chartTop = 26;
  const chartBottom = 174;
  const chartLeft = 58;
  const chartRight = 594;
  const chartHeight = chartBottom - chartTop;
  const xStep = items.length > 1 ? (chartRight - chartLeft) / (items.length - 1) : 0;
  const points = items.map((item, index) => {
    const x = items.length > 1 ? chartLeft + index * xStep : (chartLeft + chartRight) / 2;
    const y = chartBottom - (item.revenueCents / maxValue) * chartHeight;
    return { ...item, x, y };
  });
  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${chartBottom} L ${points[0].x} ${chartBottom} Z`
    : '';
  const lastPoint = points[points.length - 1];

  function handleDragStart(event) {
    dragStartX.current = event.clientX ?? event.touches?.[0]?.clientX ?? null;
  }

  function handleDragEnd(event) {
    if (dragStartX.current === null) return;
    const endX = event.clientX ?? event.changedTouches?.[0]?.clientX ?? null;
    if (endX === null) return;

    const distance = endX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(distance) < 36) return;

    setActiveSlide((current) => {
      if (distance < 0) return Math.min(1, current + 1);
      return Math.max(0, current - 1);
    });
  }

  return (
    <div className="revenue-line-card revenue-carousel-card">
      <div className="revenue-line-header">
        <div>
          <span>Faturamento</span>
          <strong>{money(totalCents)}</strong>
        </div>
        <DropdownSelect
          className="period-dropdown"
          value={mode}
          options={[
            { value: 'week', label: 'Semanal' },
            { value: 'month', label: 'Mensal' },
          ]}
          onChange={onModeChange}
          ariaLabel="Selecionar período do gráfico"
        />
      </div>

      <div
        className="revenue-carousel-viewport"
        onPointerDown={handleDragStart}
        onPointerUp={handleDragEnd}
        onTouchStart={handleDragStart}
        onTouchEnd={handleDragEnd}
      >
        <div
          className="revenue-carousel-track"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          <div className="revenue-carousel-slide">
            <svg className="revenue-line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Gráfico de faturamento em linha">
              <defs>
                <linearGradient id="revenueArea" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
                </linearGradient>
                <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {[0, 1 / 3, 2 / 3, 1].map((ratio) => {
                const y = chartBottom - ratio * chartHeight;
                return <line key={ratio} x1={chartLeft} x2={chartRight} y1={y} y2={y} />;
              })}

              {[0, 1 / 3, 2 / 3, 1].map((ratio) => {
                const value = Math.round(maxValue * ratio);
                const y = chartBottom - ratio * chartHeight;
                return (
                  <text key={ratio} className="revenue-y-label" x="16" y={y + 4}>
                    {formatCompactMoney(value)}
                  </text>
                );
              })}

              {areaPath && <path className="revenue-area" d={areaPath} />}
              {linePath && <path className="revenue-line" d={linePath} filter="url(#lineGlow)" />}

              {lastPoint && (
                <>
                  <text className="revenue-value-badge" x={Math.max(chartLeft, lastPoint.x - 44)} y={lastPoint.y - 18}>
                    {money(lastPoint.revenueCents).replace('R$ ', 'R$ ')}
                  </text>
                  <circle className="revenue-dot-outer" cx={lastPoint.x} cy={lastPoint.y} r="11" />
                  <circle className="revenue-dot" cx={lastPoint.x} cy={lastPoint.y} r="6" />
                </>
              )}

              {points.map((point) => (
                <text key={point.key} className="revenue-x-label" x={point.x} y="210">
                  {point.label}
                </text>
              ))}
            </svg>
          </div>

          <div className="revenue-carousel-slide">
            <RevenueBarChart items={items} maxValue={maxValue} />
          </div>
        </div>
      </div>

      <div className="revenue-carousel-dots" aria-label="Alternar visualização de faturamento">
        {[
          { key: 'line', label: 'Linha' },
          { key: 'bars', label: 'Barras' },
        ].map((slide, index) => (
          <button
            key={slide.key}
            type="button"
            className={activeSlide === index ? 'active' : ''}
            onClick={() => setActiveSlide(index)}
            aria-label={`Mostrar gráfico de ${slide.label}`}
          />
        ))}
      </div>
    </div>
  );
}

function RevenueBarChart({ items, maxValue }) {
  const width = 640;
  const height = 230;
  const chartTop = 26;
  const chartBottom = 174;
  const chartLeft = 58;
  const chartRight = 594;
  const chartHeight = chartBottom - chartTop;
  const chartWidth = chartRight - chartLeft;
  const barGap = items.length > 16 ? 5 : 10;
  const barWidth = Math.max(8, Math.min(34, (chartWidth - barGap * Math.max(0, items.length - 1)) / Math.max(1, items.length)));
  const step = items.length > 1 ? chartWidth / items.length : chartWidth;

  return (
    <svg className="revenue-line-chart revenue-bar-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Gráfico de faturamento em barras">
      {[0, 1 / 3, 2 / 3, 1].map((ratio) => {
        const y = chartBottom - ratio * chartHeight;
        return <line key={ratio} x1={chartLeft} x2={chartRight} y1={y} y2={y} />;
      })}

      {[0, 1 / 3, 2 / 3, 1].map((ratio) => {
        const value = Math.round(maxValue * ratio);
        const y = chartBottom - ratio * chartHeight;
        return (
          <text key={ratio} className="revenue-y-label" x="16" y={y + 4}>
            {formatCompactMoney(value)}
          </text>
        );
      })}

      {items.map((item, index) => {
        const x = chartLeft + index * step + (step - barWidth) / 2;
        const barHeight = Math.max(item.revenueCents > 0 ? 4 : 0, (item.revenueCents / maxValue) * chartHeight);
        const y = chartBottom - barHeight;
        const segments = item.segments?.length ? item.segments : [
          { professionalId: 'total', color: '#2563eb', revenueCents: item.revenueCents },
        ];
        const segmentTotal = segments.reduce((sum, segment) => sum + (segment.revenueCents || 0), 0) || item.revenueCents || 1;
        let segmentOffset = chartBottom;

        return (
          <g key={item.key}>
            {barHeight > 0 && (
              <rect
                className="revenue-bar-bg"
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="7"
              />
            )}
            {segments.map((segment, segmentIndex) => {
              const segmentHeight = Math.max(2, ((segment.revenueCents || 0) / segmentTotal) * barHeight);
              segmentOffset -= segmentHeight;
              return (
                <rect
                  key={segment.professionalId}
                  className="revenue-bar-segment"
                  x={x}
                  y={segmentOffset}
                  width={barWidth}
                  height={segmentHeight}
                  rx={segmentIndex === segments.length - 1 ? 7 : 0}
                  fill="#2563eb"
                />
              );
            })}

            <text className="revenue-x-label" x={x + barWidth / 2} y="210">
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
const serviceDistributionColors = ['#2563eb', '#60a5fa', '#8b5cf6', '#7c9ce8', '#9ca3af'];

function FinanceDistributionCarousel({ serviceItems, serviceTotal, paymentItems }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const dragStartX = useRef(null);
  const slides = [
    {
      key: 'services',
      label: 'Serviços',
      content: <ServiceDistributionChart items={serviceItems} total={serviceTotal} embedded />,
    },
    {
      key: 'payments',
      label: 'Pagamentos',
      content: <PaymentDistributionChart items={paymentItems} />,
    },
  ];

  function handleDragStart(event) {
    dragStartX.current = event.clientX ?? event.touches?.[0]?.clientX ?? null;
  }

  function handleDragEnd(event) {
    if (dragStartX.current === null) return;
    const endX = event.clientX ?? event.changedTouches?.[0]?.clientX ?? null;
    if (endX === null) return;

    const distance = endX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(distance) < 36) return;

    setActiveSlide((current) => {
      if (distance < 0) return Math.min(slides.length - 1, current + 1);
      return Math.max(0, current - 1);
    });
  }

  return (
    <section
      className="finance-distribution-carousel"
      aria-label="Indicadores financeiros"
      onPointerDown={handleDragStart}
      onPointerUp={handleDragEnd}
      onTouchStart={handleDragStart}
      onTouchEnd={handleDragEnd}
    >
      <div
        className="finance-carousel-track"
        style={{ transform: `translateX(-${activeSlide * 100}%)` }}
      >
        {slides.map((slide) => (
          <div className="finance-carousel-slide" key={slide.key}>
            {slide.content}
          </div>
        ))}
      </div>

      <div className="finance-carousel-dots" aria-label="Alternar indicador">
        {slides.map((slide, index) => (
          <button
            key={slide.key}
            type="button"
            className={activeSlide === index ? 'active' : ''}
            onClick={() => setActiveSlide(index)}
            aria-label={`Mostrar ${slide.label}`}
          />
        ))}
      </div>
    </section>
  );
}

function PaymentDistributionChart({ items }) {
  return (
    <section className="payment-distribution-card">
      <h2>Formas de pagamento</h2>
      <div className="payment-distribution-list">
        {items.map((item) => (
          <div key={item.method}>
            <span className="payment-method-label">
              <i className={item.method}>{item.icon}</i>
              {item.label}
            </span>
            <strong>{money(item.totalCents)}</strong>
            <em>{item.percent}%</em>
          </div>
        ))}
      </div>
    </section>
  );
}
function ServiceDistributionChart({ items, total, embedded = false }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <section className={`service-distribution-card ${embedded ? 'embedded' : ''}`}>
      <h2>Distribuição de serviços</h2>
      <div className="service-distribution-content">
        <div className="service-donut-wrap">
          <svg className="service-donut" viewBox="0 0 120 120" role="img" aria-label="Distribuição de serviços">
            <circle className="service-donut-track" cx="60" cy="60" r={radius} />
            {items.map((item) => {
              const dash = (item.percent / 100) * circumference;
              const segment = (
                <circle
                  key={item.label}
                  className="service-donut-segment"
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke={item.color}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += dash;
              return segment;
            })}
          </svg>
          <div className="service-donut-center">
            <strong>{total}</strong>
            <span>Total</span>
          </div>
        </div>

        <div className="service-distribution-list">
          {items.map((item) => (
            <div key={item.label}>
              <span><i style={{ background: item.color }} /> {item.label}</span>
              <strong>{item.displayPercent ?? item.percent}%</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CostsAccordion({ costs, onSaved }) {
  const [open, setOpen] = useState(false);
  const [iconMenuOpen, setIconMenuOpen] = useState(false);
  const [form, setForm] = useState({
    icon: 'home',
    description: '',
    amount: '',
    type: 'fixed',
  });
  const [editingId, setEditingId] = useState('');

  async function submit(event) {
    event.preventDefault();
    const payload = {
      icon: form.icon,
      description: form.description,
      amountCents: Math.round(Number(form.amount || 0) * 100),
      type: form.type,
    };

    if (editingId) {
      await api.post(`/costs/${editingId}`, payload);
    } else {
      await api.post('/costs', payload);
    }

    setForm({ icon: 'home', description: '', amount: '', type: 'fixed' });
    setEditingId('');
    onSaved();
  }

  function edit(cost) {
    setOpen(true);
    setEditingId(cost.id);
    setForm({
      icon: cost.icon || 'home',
      description: cost.description,
      amount: String((cost.amountCents || 0) / 100),
      type: cost.type,
    });
  }

  async function remove(cost) {
    await api.post(`/costs/${cost.id}/delete`);
    onSaved();
  }

  return (
    <div className="costs-box">
      <button className="costs-toggle" onClick={() => setOpen(!open)}>
        <Wallet size={18} />
        Adicionar custos
      </button>

      {open && (
        <div className="costs-panel">
          <form className="cost-form" onSubmit={submit}>
            <div className="icon-picker single-picker cost-icon-field">
              <button
                type="button"
                onClick={() => setIconMenuOpen(!iconMenuOpen)}
                title="Selecionar ícone"
              >
                <CostIcon type={form.icon} />
              </button>
              {iconMenuOpen && (
                <div className="icon-menu">
                  {['home', 'wallet', 'receipt'].map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      className={form.icon === icon ? 'active' : ''}
                      onClick={() => {
                        setForm({ ...form, icon });
                        setIconMenuOpen(false);
                      }}
                    >
                      <CostIcon type={icon} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input
              className="cost-description-field"
              placeholder="Descrição"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              required
            />
            <input
              className="cost-amount-field"
              type="number"
              min="0"
              step="0.01"
              placeholder="Custo"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })}
              required
            />
            <DropdownSelect
              className="cost-type-field"
              value={form.type}
              options={[
                { value: 'variable', label: 'Variável' },
                { value: 'fixed', label: 'Fixo mensal' },
              ]}
              onChange={(type) => setForm({ ...form, type })}
              ariaLabel="Selecionar tipo de custo"
            />
            <button className="cost-submit-button">{editingId ? 'Atualizar' : 'Adicionar'}</button>
          </form>

          <div className="cost-list">
            {costs.length === 0 && <p className="empty">Nenhum custo cadastrado.</p>}
            {costs.map((cost) => (
              <div className="cost-row" key={cost.id}>
                <CostIcon type={cost.icon} />
                <strong>{cost.description}</strong>
                <span>{money(cost.amountCents)}</span>
                <small>{cost.type === 'fixed' ? 'Fixo' : 'Variável'}</small>
                <button onClick={() => edit(cost)} type="button">
                  <Pencil size={16} />
                </button>
                <button onClick={() => remove(cost)} type="button">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ClosingScreen({ appointments, professionals, costs, onBack }) {
  const currentMonth = localMonthKey(new Date());
  const monthAppointments = appointments.filter((appointment) =>
    appointmentDateKey(appointment).slice(0, 7) === currentMonth,
  );
  const report = buildReport(monthAppointments);
  const costsTotal = costs.reduce((sum, cost) => sum + cost.amountCents, 0);
  const profitCents = report.revenueCents - report.commissionCents - costsTotal;
  const salaryRows = professionals
    .map((professional) => {
      const professionalReport = buildReport(
        monthAppointments.filter(
          (appointment) => appointment.professionalId === professional.id,
        ),
      );
      return {
        professional,
        commissionCents: professionalReport.commissionCents,
      };
    })
    .filter((row) => row.commissionCents > 0);

  return (
    <div className="screen-column closing-screen">
      <PageTitle title="Fechamento de Caixa" />
      <div className="reports-grid">
        <MetricPanel title="Lucro total" value={money(profitCents)} />
        <MetricPanel title="Salários a pagar" value={money(report.commissionCents)} />
        <MetricPanel title="Custos" value={money(costsTotal)} />
        <MetricPanel title="Faturamento" value={money(report.revenueCents)} />
      </div>

      <section className="panel">
        <SectionTitle eyebrow="Saídas" title="Salários e gastos" compact />
        <div className="closing-list">
          {salaryRows.length === 0 && costs.length === 0 && (
            <p className="empty">Nenhuma saída neste mês.</p>
          )}
          {salaryRows.map((row) => (
            <div className="closing-row" key={row.professional.id}>
              <span
                className="color-dot"
                style={{ background: row.professional.color || '#111827' }}
              />
              <strong>Salário {row.professional.name}</strong>
              <span>{money(row.commissionCents)}</span>
            </div>
          ))}
          {costs.map((cost) => (
            <div className="closing-row" key={cost.id}>
              <CostIcon type={cost.icon} />
              <strong>{cost.description}</strong>
              <span>{money(cost.amountCents)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MetricPanel({ title, value, hint }) {
  return (
    <div className="panel metric-panel">
      <span>{title}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

function CostIcon({ type }) {
  if (type === 'receipt') return <ReceiptText size={18} />;
  if (type === 'wallet') return <Wallet size={18} />;
  return <Home size={18} />;
}

function ReportCard({ title, report, action, children }) {
  return (
    <div className="panel">
      <div className="report-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
      <div className="metrics">
        <Metric label="Faturamento" value={money(report.revenueCents)} />
        <Metric label="Comissões" value={money(report.commissionCents)} />
        <Metric label="Atendimentos" value={report.appointmentsCount} />
        <Metric label="Líquido loja" value={money(report.netForShopCents)} />
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function AppointmentList({ appointments, onDeleted }) {
  if (appointments.length === 0) {
    return <p className="empty">Nenhum atendimento neste dia.</p>;
  }

  async function deleteAppointment(appointment) {
    const confirmed = window.confirm(
      `Excluir atendimento de ${money(appointment.totalCents)}? Esta ação não pode ser desfeita.`,
    );

    if (!confirmed) {
      return;
    }

    await api.post(`/appointments/${appointment.id}/delete`);
    await onDeleted?.();
  }

  return (
    <div className="table appointment-table">
      {appointments.map((appointment) => (
        <div className="table-row appointment-row" key={appointment.id}>
          <span className="sale-time">{timeOnly(appointment.createdAt)}</span>
          <span className="sale-name">{appointment.professionalName}</span>
          <span className="sale-service">{appointment.serviceName}</span>
          <span className="sale-payment">
            <span>{paymentLabels[appointment.paymentMethod]}</span>
            {appointment.paymentFeeCents > 0 && <small>Taxa {money(appointment.paymentFeeCents)}</small>}
          </span>
          <strong className="sale-total">{money(appointment.totalCents)}</strong>
          <button
            className="sale-delete-button"
            type="button"
            title="Excluir atendimento"
            aria-label="Excluir atendimento"
            onClick={() => deleteAppointment(appointment)}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

function SettingsScreen({
  user,
  barbershop,
  users,
  professionals,
  services,
  initialTab = 'company',
  onSaved,
}) {
  const canManageSettings = user.role === 'owner' || user.role === 'admin';
  const [tab, setTab] = useState(initialTab === 'theme' ? 'company' : initialTab);
  const [mobileSectionOpen, setMobileSectionOpen] = useState(false);

  useEffect(() => {
    setTab(initialTab === 'theme' ? 'company' : initialTab);
    setMobileSectionOpen(false);
  }, [initialTab]);

  if (!canManageSettings) {
    return (
      <div className="screen-column settings-modern-shell">
        <section className="settings-modern-content single">
          <SettingsSectionHeader title="Minha conta" description="Atualize seus dados de acesso." />
          <ProfileEditor user={user} authUser={user} onSaved={onSaved} />
        </section>
      </div>
    );
  }

  const sections = buildSettingsSections({ barbershop, professionals, services, users, user });
  const selectedSection = sections.find((section) => section.id === tab);
  const activeSection = selectedSection && !selectedSection.disabled ? selectedSection : sections[0];
  const scheduleBookingSlug = barbershop?.publicSlug || clientSlugify(barbershop?.name || '') || barbershop?.id;
  const scheduleBookingUrl = scheduleBookingSlug ? barberProUrl(`/agendar/${scheduleBookingSlug}`) : '';
  const activeContent = renderSettingsSection({
    tab: activeSection.id,
    barbershop,
    users,
    professionals,
    services,
    authUser: user,
    onSaved,
  });

  return (
    <div className={`settings-modern-shell no-inner-sidebar ${mobileSectionOpen ? 'section-open' : ''}`}>
      <div className="settings-mobile-list">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className={`settings-mobile-card ${section.disabled ? 'locked' : ''}`}
            disabled={section.disabled}
            onClick={() => {
              if (section.disabled) return;
              if (section.href) {
                window.open(section.href, '_blank', 'noopener,noreferrer');
                return;
              }
              setTab(section.id);
              setMobileSectionOpen(true);
            }}
          >
            <span className="settings-section-icon">{section.icon}</span>
            <span>
              <strong>{section.label}</strong>
              <small>{section.description}</small>
            </span>
            <em>{section.status}</em>
            {section.disabled ? <Lock size={17} /> : <ChevronRight size={18} />}
          </button>
        ))}
      </div>


      <section className="settings-modern-content">
        <button
          type="button"
          className="settings-mobile-back"
          onClick={() => setMobileSectionOpen(false)}
        >
          <ArrowLeft size={18} />
          Configurações
        </button>
        <SettingsSectionHeader
          title={activeSection.label}
          description={activeSection.description}
          action={activeSection.id === 'schedule' && scheduleBookingUrl ? (
            <button
              type="button"
              className="settings-view-booking-link"
              onClick={() => window.open(scheduleBookingUrl, '_blank', 'noopener,noreferrer')}
              aria-label="Ver agenda"
              title="Ver agenda"
            >
              <CalendarClock size={17} />
              <span>Ver agenda</span>
            </button>
          ) : null}
        />
        {activeContent}
      </section>
    </div>
  );
}

function buildSettingsSections({ barbershop, professionals, services, users, user }) {
  const paymentSettings = normalizePaymentSettings(barbershop?.paymentSettings);
  const enabledPayments = Object.values(paymentSettings).filter((item) => item.enabled).length;
  const legalOk = barbershop?.legalAcceptedVersion === legalDocumentVersion;
  const supportMessage = buildSupportWhatsAppMessage(user, barbershop);

  return [
    {
      id: 'company',
      label: 'Empresa',
      description: 'Dados da barbearia e link público.',
      status: barbershop?.name ? 'Completo' : 'Pendente',
      icon: <Store size={20} />,
    },
    {
      id: 'account',
      label: 'Conta do dono',
      description: 'Nome, email e senha do responsável.',
      status: users?.find((item) => item.role === 'owner')?.email || 'Conta principal',
      icon: <UserRound size={20} />,
    },
    {
      id: 'theme',
      label: 'Aparência',
      description: 'Personalização visual em desenvolvimento.',
      status: 'Disponível em breve',
      icon: <Pencil size={20} />,
      disabled: true,
    },
    {
      id: 'team',
      label: 'Equipe',
      description: 'Profissionais e acessos.',
      status: `${professionals.length} profissional${professionals.length === 1 ? '' : 'is'}`,
      icon: <Users size={20} />,
    },
    {
      id: 'services',
      label: 'Serviços',
      description: 'Serviços e valores cobrados.',
      status: `${services.length} serviço${services.length === 1 ? '' : 's'}`,
      icon: <Scissors size={20} />,
    },
    {
      id: 'payments',
      label: 'Métodos de pagamento',
      description: 'Formas aceitas e taxas.',
      status: `${enabledPayments} ativo${enabledPayments === 1 ? '' : 's'}`,
      icon: <CreditCard size={20} />,
    },
    {
      id: 'schedule',
      label: 'Agendamento',
      description: 'Horários e intervalos da agenda.',
      status: `${barbershop?.scheduleStartHour ?? 8}:00 às ${barbershop?.scheduleEndHour ?? 18}:00`,
      icon: <CalendarClock size={20} />,
    },
    {
      id: 'legal',
      label: 'Documentos legais',
      description: 'Contrato, termos, privacidade e cookies.',
      status: legalOk ? `Aceite v${legalDocumentVersion}` : 'Pendente',
      icon: <FileCheck2 size={20} />,
    },
    {
      id: 'support',
      label: 'Suporte',
      description: 'Fale com a IA Dreams pelo WhatsApp.',
      status: 'WhatsApp',
      icon: <Phone size={20} />,
      href: buildWhatsAppUrl('51997932297', supportMessage),
    },
  ];
}

function renderSettingsSection({ tab, barbershop, users, professionals, services, authUser, onSaved }) {
  const ownerUser = users?.find((item) => item.role === 'owner') || users?.[0];

  if (tab === 'company') return <CompanyEditor barbershop={barbershop} onSaved={onSaved} />;
  if (tab === 'account') return ownerUser ? <ProfileEditor user={ownerUser} authUser={authUser} onSaved={onSaved} /> : <div className="panel empty">Conta do dono não encontrada.</div>;
  if (tab === 'theme') return <ThemeEditor barbershop={barbershop} onSaved={onSaved} />;
  if (tab === 'team') {
    return (
      <div className="settings-grid">
        <CreateProfessional onSaved={onSaved} />
        <ProfessionalsEditor professionals={professionals} users={users} onSaved={onSaved} />
      </div>
    );
  }
  if (tab === 'services') return <ServicesEditor services={services} onSaved={onSaved} />;
  if (tab === 'payments') return <PaymentMethodsEditor barbershop={barbershop} onSaved={onSaved} />;
  if (tab === 'schedule') return <ScheduleSettings barbershop={barbershop} onSaved={onSaved} />;
  if (tab === 'legal') return <LegalSettingsPanel barbershop={barbershop} />;
  return null;
}

function SettingsSectionHeader({ title, description, action = null }) {
  return (
    <header className="settings-section-header">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}

function LegalSettingsPanel({ barbershop }) {
  const acceptedAt = barbershop?.legalAcceptedAt ? formatDateTime(barbershop.legalAcceptedAt) : 'Ainda não aceito';
  const acceptedVersion = barbershop?.legalAcceptedVersion || 'Pendente';
  const acceptedEmail = barbershop?.legalAcceptedByEmail || 'Não registrado';
  const publicLinks = [
    ['Contrato', barberProPath('/legal/contrato')],
    ['Termos de Uso', barberProPath('/legal/termos')],
    ['Privacidade', barberProPath('/legal/privacidade')],
    ['Cookies', barberProPath('/legal/cookies')],
  ];

  return (
    <div className="settings-grid legal-settings-grid">
      <section className="panel legal-settings-summary">
        <SectionTitle eyebrow="Legal" title="Documentos aceitos" compact />
        <div className="legal-acceptance-facts">
          <span><strong>Versão atual</strong>{legalDocumentVersion}</span>
          <span><strong>Versão aceita</strong>{acceptedVersion}</span>
          <span><strong>Data do aceite</strong>{acceptedAt}</span>
          <span><strong>Email do aceite</strong>{acceptedEmail}</span>
        </div>
        <p>
          Sempre que a IA Dreams alterar a versão dos documentos, o app poderá solicitar um novo aceite antes de liberar o acesso.
        </p>
        <div className="legal-public-links">
          {publicLinks.map(([label, href]) => (
            <a key={href} href={href} target="_blank" rel="noreferrer">{label}</a>
          ))}
        </div>
      </section>

      <section className="panel legal-settings-docs">
        <SectionTitle eyebrow="Consulta" title="Documentos legais" compact />
        <LegalDocumentsViewer compact />
      </section>
    </div>
  );
}
function ProfileEditor({ user, authUser, onSaved }) {
  const targetUser = user || {};
  const actingUser = authUser || targetUser;
  const [form, setForm] = useState({
    name: targetUser.name || '',
    email: targetUser.email || '',
    currentPassword: '',
    adminPassword: '',
    password: '',
    confirmPassword: '',
  });
  const editingUserIdRef = useRef(targetUser.id);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const issues = form.password ? getPasswordIssues(form.password) : [];
  const isAdminEditingClient = actingUser?.role === 'admin' && actingUser.id !== targetUser.id;

  useEffect(() => {
    const changedUser = editingUserIdRef.current !== targetUser.id;
    editingUserIdRef.current = targetUser.id;

    setForm((current) => ({
      name: targetUser.name || '',
      email: targetUser.email || '',
      currentPassword: changedUser ? '' : current.currentPassword,
      adminPassword: changedUser ? '' : current.adminPassword,
      password: changedUser ? '' : current.password,
      confirmPassword: changedUser ? '' : current.confirmPassword,
    }));

    if (changedUser) {
      setMessage('');
      setError('');
    }
  }, [targetUser.id, targetUser.name, targetUser.email]);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    const changingPassword = Boolean(form.password || form.confirmPassword || form.currentPassword || form.adminPassword);

    if (changingPassword) {
      if (!form.password) {
        setError('Informe a nova senha.');
        return;
      }
      if (issues.length > 0) {
        setError('Complete os requisitos da senha.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('As senhas não conferem.');
        return;
      }
      if (isAdminEditingClient && !form.adminPassword) {
        setError('Informe sua senha de admin para alterar a senha do cliente.');
        return;
      }
      if (!isAdminEditingClient && !form.currentPassword) {
        setError('Informe sua senha atual para alterar a senha.');
        return;
      }
    }

    const payload = {
      name: form.name,
      email: form.email,
      ...(changingPassword
        ? {
            currentPassword: form.currentPassword,
            adminPassword: form.adminPassword,
            password: form.password,
            confirmPassword: form.confirmPassword,
          }
        : {}),
    };

    if (!targetUser.id) {
      setError('Conta não encontrada. Recarregue o app e tente novamente.');
      return;
    }

    const response = await api.post('/users/' + targetUser.id, payload);
    if (response.data?.error) {
      setError(response.data.error);
      return;
    }

    setForm((current) => ({
      ...current,
      currentPassword: '',
      adminPassword: '',
      password: '',
      confirmPassword: '',
    }));
    setMessage('Perfil atualizado.');
    onSaved();
  }

  return (
    <form className="panel stack-form" onSubmit={submit}>
      <SectionTitle eyebrow="Dados da conta" title="Perfil do responsável" compact />
      <input
        value={form.name}
        onChange={(event) => setForm({ ...form, name: event.target.value })}
      />
      <input
        type="email"
        value={form.email}
        onChange={(event) => setForm({ ...form, email: event.target.value })}
      />
      <div className={`password-collapse ${passwordOpen ? 'open' : ''}`}>
        <button
          type="button"
          className="password-collapse-toggle"
          onClick={() => setPasswordOpen((current) => !current)}
          aria-expanded={passwordOpen}
        >
          <span>
            <strong>Alterar senha</strong>
            <small>{isAdminEditingClient ? 'Informe sua senha admin para liberar a troca.' : 'Informe sua senha atual antes de criar uma nova.'}</small>
          </span>
          <ChevronDown size={18} />
        </button>

        {passwordOpen && (
          <div className="password-collapse-content">
            {isAdminEditingClient ? (
              <input
                type="password"
                placeholder="Senha do admin"
                value={form.adminPassword}
                onChange={(event) => setForm({ ...form, adminPassword: event.target.value })}
              />
            ) : (
              <input
                type="password"
                placeholder="Senha atual"
                value={form.currentPassword}
                onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
              />
            )}
            <input
              type="password"
              placeholder="Nova senha"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <input
              type="password"
              placeholder="Confirmar nova senha"
              value={form.confirmPassword}
              onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
            />
            {issues.length > 0 && <PasswordRules issues={issues} />}
          </div>
        )}
      </div>
      {error && <Message tone="error">{error}</Message>}
      {message && <Message tone="success">{message}</Message>}
      <button>Salvar perfil</button>
    </form>
  );
}
function CompanyEditor({ barbershop, onSaved }) {
  const [form, setForm] = useState({
    name: barbershop?.name || '',
    ownerName: barbershop?.ownerName || '',
    contact: barbershop?.contact || '',
  });
  const [copied, setCopied] = useState(false);
  const bookingSlug = barbershop?.publicSlug || clientSlugify(barbershop?.name || form.name) || barbershop?.id;
  const bookingUrl = bookingSlug ? barberProUrl(`/agendar/${bookingSlug}`) : '';

  useEffect(() => {
    setForm({
      name: barbershop?.name || '',
      ownerName: barbershop?.ownerName || '',
      contact: barbershop?.contact || '',
    });
  }, [barbershop]);

  async function submit(event) {
    event.preventDefault();
    await api.post('/barbershop', form);
    onSaved();
  }

  async function copyBookingLink() {
    if (!bookingUrl) return;

    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="settings-company-layout">
      <div className="panel">
        <SectionTitle eyebrow="Empresa" title="Perfil da barbearia" compact />
        <form className="stack-form" onSubmit={submit}>
          <input
            placeholder="Nome da barbearia"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <input
            placeholder="Responsável"
            value={form.ownerName}
            onChange={(event) => setForm({ ...form, ownerName: event.target.value })}
          />
          <input
            placeholder="Contato"
            value={form.contact}
            onChange={(event) => setForm({ ...form, contact: event.target.value })}
          />
          <button>Salvar empresa</button>
        </form>
      </div>

      <div className="panel public-link-panel">
        <SectionTitle eyebrow="Agenda online" title="Link de agendamento" compact />
        <p>
          Envie este link no WhatsApp, Instagram ou bio para os clientes solicitarem horário.
        </p>
        <div className="public-link-box">
          <span>{bookingUrl || 'Salve o nome da barbearia para gerar o link.'}</span>
        </div>
        <div className="public-link-actions">
          <button type="button" onClick={copyBookingLink} disabled={!bookingUrl}>
            {copied ? 'Copiado' : 'Copiar link'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => bookingUrl && window.open(bookingUrl, '_blank', 'noopener,noreferrer')}
            disabled={!bookingUrl}
          >
            Abrir página
          </button>
        </div>
      </div>
    </div>
  );
}
function ThemeEditor({ barbershop, onSaved }) {
  const defaultTheme = {
    logoUrl: '',
    panelColor: '#ffffff',
    textColor: '#111827',
    accentColor: '#111827',
  };
  const [form, setForm] = useState(defaultTheme);

  useEffect(() => {
    setForm({
      logoUrl: barbershop?.logoUrl || '',
      panelColor: barbershop?.panelColor || '#ffffff',
      textColor: barbershop?.textColor || '#111827',
      accentColor: barbershop?.accentColor || '#111827',
    });
  }, [barbershop]);

  async function submit(event) {
    event.preventDefault();
    await api.post('/barbershop', form);
    onSaved();
  }

  async function resetTheme() {
    setForm(defaultTheme);
    await api.post('/barbershop', defaultTheme);
    onSaved();
  }

  return (
    <div className="panel">
      <SectionTitle eyebrow="Visual" title="Customização do app" compact />
      <form className="stack-form" onSubmit={submit}>
        <input
          placeholder="Logo PNG por URL ou base64"
          value={form.logoUrl}
          onChange={(event) => setForm({ ...form, logoUrl: event.target.value })}
        />
        <div className="theme-grid">
          <label>
            Painel
            <input
              type="color"
              value={form.panelColor}
              onChange={(event) => setForm({ ...form, panelColor: event.target.value })}
            />
          </label>
          <label>
            Letras
            <input
              type="color"
              value={form.textColor}
              onChange={(event) => setForm({ ...form, textColor: event.target.value })}
            />
          </label>
          <label>
            Destaque
            <input
              type="color"
              value={form.accentColor}
              onChange={(event) => setForm({ ...form, accentColor: event.target.value })}
            />
          </label>
        </div>
        <div className="button-row">
          <button>Salvar visual</button>
          <button type="button" className="secondary-button" onClick={resetTheme}>
            Redefinir padrão
          </button>
        </div>
      </form>
    </div>
  );
}


function PaymentMethodsEditor({ barbershop, onSaved }) {
  const [settings, setSettings] = useState(() => normalizePaymentSettings(barbershop?.paymentSettings));

  useEffect(() => {
    setSettings(normalizePaymentSettings(barbershop?.paymentSettings));
  }, [barbershop]);

  function updateMethod(method, patch) {
    setSettings((current) => ({
      ...current,
      [method]: {
        ...current[method],
        ...patch,
      },
    }));
  }

  async function submit(event) {
    event.preventDefault();
    await api.post('/barbershop', { paymentSettings: settings });
    onSaved();
  }

  return (
    <div className="panel payment-methods-panel">
      <SectionTitle eyebrow="Pagamentos" title="Métodos de pagamento" compact />
      <form className="payment-methods-form" onSubmit={submit}>
        {paymentMethodOptions.map((method) => {
          const methodSettings = settings[method.value] || defaultPaymentSettings[method.value];
          return (
            <div className="payment-method-row" key={method.value}>
              <div className="payment-method-name">
                <i>{paymentMethodIcon(method.value, 18)}</i>
                <div>
                  <strong>{method.title}</strong>
                  <span>{method.description}</span>
                </div>
              </div>
              <label className="payment-method-toggle">
                <input
                  type="checkbox"
                  checked={methodSettings.enabled}
                  onChange={(event) => updateMethod(method.value, { enabled: event.target.checked })}
                />
                <span>{methodSettings.enabled ? 'Ativo' : 'Inativo'}</span>
              </label>
              <label className="payment-method-fee">
                Taxa
                <div className="percent-field">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={methodSettings.feePercent}
                    onChange={(event) => updateMethod(method.value, { feePercent: event.target.value })}
                  />
                  <span>%</span>
                </div>
              </label>
            </div>
          );
        })}
        <button className="payment-methods-save">Salvar métodos</button>
      </form>
    </div>
  );
}
function ScheduleSettings({ barbershop, onSaved }) {
  const [form, setForm] = useState(() => ({
    scheduleWeeklyHours: normalizeScheduleWeeklyHours(barbershop?.scheduleWeeklyHours, barbershop),
    scheduleSlotMinutes: barbershop?.scheduleSlotMinutes ?? 60,
  }));
  const [bookingForm, setBookingForm] = useState(() => ({
    bookingLogoUrl: barbershop?.bookingLogoUrl || barbershop?.logoUrl || '',
    bookingMobileLogoUrl: barbershop?.bookingMobileLogoUrl || '',
    bookingProfileLogoUrl: barbershop?.bookingProfileLogoUrl || '',
    bookingDisplayName: barbershop?.bookingDisplayName || barbershop?.name || '',
    bookingSlogan: barbershop?.bookingSlogan || 'Agende seu horário em poucos segundos',
    bookingAccentColor: normalizeHexColor(barbershop?.bookingAccentColor, publicBookingDefaultAccentColor),
  }));
  const [bookingIdentityError, setBookingIdentityError] = useState('');
  const [bookingImageSaving, setBookingImageSaving] = useState('');
  const [bookingPlansError, setBookingPlansError] = useState('');
  const [bookingPlanForm, setBookingPlanForm] = useState({ title: '', description: '', priceText: '' });
  const [blockedForm, setBlockedForm] = useState(defaultBlockedIntervalForm());
  const [extraForm, setExtraForm] = useState(defaultExtraIntervalForm());
  const [extraError, setExtraError] = useState('');
  const [showBlockedForm, setShowBlockedForm] = useState(false);
  const [showExtraForm, setShowExtraForm] = useState(false);
  const [showWeeklyHours, setShowWeeklyHours] = useState(false);
  const [showBookingIdentity, setShowBookingIdentity] = useState(false);
  const [showBookingPlans, setShowBookingPlans] = useState(false);
  const [showConfirmationMode, setShowConfirmationMode] = useState(false);
  const [confirmationMode, setConfirmationMode] = useState(
    barbershop?.bookingConfirmationMode === 'automatic' ? 'automatic' : 'manual',
  );
  const bookingPlansAvailable = false;
  const [lastEditedScheduleDay, setLastEditedScheduleDay] = useState('monday');
  const previousScheduleShopIdRef = useRef(barbershop?.id || '');
  const scheduleEditingRef = useRef(false);
  const confirmationEditingRef = useRef(false);
  const blockedIntervals = normalizeScheduleBlockedIntervals(barbershop?.scheduleBlockedIntervals);
  const extraIntervals = normalizeScheduleExtraIntervals(barbershop?.scheduleExtraIntervals);
  const bookingPlans = Array.isArray(barbershop?.bookingPlans) ? barbershop.bookingPlans.filter((plan) => plan?.title) : [];
  const normalizedCurrentWeeklyHours = normalizeScheduleWeeklyHours(barbershop?.scheduleWeeklyHours, barbershop);
  const bookingIdentityChanged =
    bookingForm.bookingDisplayName !== (barbershop?.bookingDisplayName || barbershop?.name || '') ||
    bookingForm.bookingSlogan !== (barbershop?.bookingSlogan || 'Agende seu horário em poucos segundos') ||
    bookingForm.bookingAccentColor !== normalizeHexColor(barbershop?.bookingAccentColor, publicBookingDefaultAccentColor);
  const agendaChanged =
    JSON.stringify(form.scheduleWeeklyHours) !== JSON.stringify(normalizedCurrentWeeklyHours) ||
    Number(form.scheduleSlotMinutes) !== Number(barbershop?.scheduleSlotMinutes ?? 60);
  const timeOptions = Array.from({ length: 24 }, (_, hour) => ({
    value: `${String(hour).padStart(2, '0')}:00`,
    label: `${String(hour).padStart(2, '0')}:00`,
  }));
  const endTimeOptions = [
    ...timeOptions.filter((option) => option.value !== '00:00'),
    { value: '23:59', label: '00:00' },
  ];

  useEffect(() => {
    const currentShopId = barbershop?.id || '';
    const shopChanged = previousScheduleShopIdRef.current !== currentShopId;
    previousScheduleShopIdRef.current = currentShopId;

    if (shopChanged || !scheduleEditingRef.current) {
      setForm({
        scheduleWeeklyHours: normalizeScheduleWeeklyHours(barbershop?.scheduleWeeklyHours, barbershop),
        scheduleSlotMinutes: barbershop?.scheduleSlotMinutes ?? 60,
      });
    }

    if (shopChanged || !confirmationEditingRef.current) {
      setConfirmationMode(barbershop?.bookingConfirmationMode === 'automatic' ? 'automatic' : 'manual');
    }

    if (shopChanged || !showBookingIdentity) {
      setBookingForm({
        bookingLogoUrl: barbershop?.bookingLogoUrl || barbershop?.logoUrl || '',
        bookingMobileLogoUrl: barbershop?.bookingMobileLogoUrl || '',
        bookingProfileLogoUrl: barbershop?.bookingProfileLogoUrl || '',
        bookingDisplayName: barbershop?.bookingDisplayName || barbershop?.name || '',
        bookingSlogan: barbershop?.bookingSlogan || 'Agende seu horário em poucos segundos',
        bookingAccentColor: normalizeHexColor(barbershop?.bookingAccentColor, publicBookingDefaultAccentColor),
      });
    }

    if (shopChanged) {
      scheduleEditingRef.current = false;
      confirmationEditingRef.current = false;
      setBookingPlanForm({ title: '', description: '', priceText: '' });
    }

    setBookingIdentityError('');
    setBookingPlansError('');
  }, [barbershop, showBookingIdentity]);

  async function saveAgenda(payload) {
    await api.post('/barbershop', payload);
    await onSaved();
  }

  function updateDay(dayKey, patch) {
    scheduleEditingRef.current = true;
    setLastEditedScheduleDay(dayKey);
    setForm((current) => ({
      ...current,
      scheduleWeeklyHours: {
        ...current.scheduleWeeklyHours,
        [dayKey]: {
          ...current.scheduleWeeklyHours[dayKey],
          ...patch,
        },
      },
    }));
  }

  function copySourceDay() {
    return form.scheduleWeeklyHours[lastEditedScheduleDay] || form.scheduleWeeklyHours.monday;
  }

  function applyLastEditedToAll() {
    scheduleEditingRef.current = true;
    const sourceDay = copySourceDay();
    setForm((current) => ({
      ...current,
      scheduleWeeklyHours: scheduleWeekConfig.reduce((acc, day) => {
        acc[day.key] = { ...sourceDay };
        return acc;
      }, {}),
    }));
  }

  function applyLastEditedToWeekdays() {
    scheduleEditingRef.current = true;
    const sourceDay = copySourceDay();
    setForm((current) => ({
      ...current,
      scheduleWeeklyHours: scheduleWeekConfig.reduce((acc, day) => {
        acc[day.key] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].includes(day.key)
          ? { ...sourceDay }
          : current.scheduleWeeklyHours[day.key];
        return acc;
      }, {}),
    }));
  }

  async function persistBookingImage(field, value) {
    const previousValue = bookingForm[field] || '';
    setBookingIdentityError('');
    setBookingImageSaving(field);
    setBookingForm((current) => ({ ...current, [field]: value }));

    try {
      await saveAgenda({ [field]: value });
    } catch {
      setBookingForm((current) => ({ ...current, [field]: previousValue }));
      setBookingIdentityError('Não foi possível salvar essa imagem. Tente novamente.');
    } finally {
      setBookingImageSaving('');
    }
  }

  function handleBookingLogoFile(file, field = 'bookingLogoUrl') {
    setBookingIdentityError('');

    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setBookingIdentityError('Use uma imagem PNG, JPG ou WebP.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      void persistBookingImage(field, String(reader.result || ''));
    };
    reader.onerror = () => {
      setBookingIdentityError('Não foi possível carregar essa imagem. Tente outra foto.');
    };
    reader.readAsDataURL(file);
  }

  async function submitBookingIdentity(event) {
    event.preventDefault();
    await saveAgenda({

      bookingDisplayName: bookingForm.bookingDisplayName.trim(),
      bookingSlogan: bookingForm.bookingSlogan.trim(),
      bookingAccentColor: normalizeHexColor(bookingForm.bookingAccentColor, publicBookingDefaultAccentColor),
    });
  }

  async function submitConfirmationMode(event) {
    event.preventDefault();
    await api.post('/barbershop', { bookingConfirmationMode: confirmationMode });
    confirmationEditingRef.current = false;
    await onSaved();
    setShowConfirmationMode(false);
  }


  async function submitBookingPlan(event) {
    event.preventDefault();
    setBookingPlansError('');

    const title = bookingPlanForm.title.trim();
    const description = bookingPlanForm.description.trim();
    const priceText = bookingPlanForm.priceText.trim();

    if (!title) {
      setBookingPlansError('Informe o nome do plano ou promocao.');
      return;
    }

    await saveAgenda({
      bookingPlans: [
        ...bookingPlans,
        {
          id: `plan-${Date.now()}`,
          title,
          description,
          priceText,
        },
      ],
    });
    setBookingPlanForm({ title: '', description: '', priceText: '' });
  }

  async function removeBookingPlan(planId) {
    await saveAgenda({
      bookingPlans: bookingPlans.filter((plan) => plan.id !== planId),
    });
  }
  async function submit(event) {
    event.preventDefault();
    const scheduleWeeklyHours = normalizeScheduleWeeklyHours(form.scheduleWeeklyHours, barbershop);
    const openDays = Object.values(scheduleWeeklyHours).filter((day) => day.enabled);
    const firstOpenDay = openDays[0] || { startTime: '08:00', endTime: '18:00' };

    await api.post('/barbershop', {
      scheduleWeeklyHours,
      scheduleStartHour: Number(firstOpenDay.startTime.slice(0, 2)),
      scheduleEndHour: firstOpenDay.endTime === '00:00' ? 23 : Number(firstOpenDay.endTime.slice(0, 2)),
      scheduleSlotMinutes: Number(form.scheduleSlotMinutes),
    });
    scheduleEditingRef.current = false;
    await onSaved();
  }

  async function addBlockedInterval(event) {
    event.preventDefault();
    const nextInterval = normalizeBlockedInterval({
      ...blockedForm,
      id: `block-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });

    if (!nextInterval) return;

    await saveAgenda({
      scheduleBlockedIntervals: [...blockedIntervals, nextInterval],
    });
    setBlockedForm(defaultBlockedIntervalForm());
    setShowBlockedForm(false);
  }

  async function removeBlockedInterval(intervalId) {
    await saveAgenda({
      scheduleBlockedIntervals: blockedIntervals.filter((interval) => interval.id !== intervalId),
    });
  }

  async function addExtraInterval(event) {
    event.preventDefault();
    setExtraError('');
    if (extraForm.scope === 'range' && extraForm.endDate < extraForm.startDate) {
      setExtraError('A data final deve ser igual ou posterior à inicial.');
      return;
    }
    const nextInterval = normalizeExtraInterval({
      ...extraForm,
      id: `extra-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    if (!nextInterval) {
      setExtraError('O horário final deve ser posterior ao início.');
      return;
    }

    const overlaps = extraIntervals.some((interval) => extraIntervalsOverlap(interval, nextInterval));
    if (overlaps) {
      setExtraError('Já existe um horário extra nesse período.');
      return;
    }

    try {
      const response = await api.post('/barbershop', { scheduleExtraIntervals: [...extraIntervals, nextInterval] });
      if (response.data.error || !response.data.scheduleExtraIntervals?.some((item) => item.id === nextInterval.id)) {
        setExtraError(response.data.error || 'O servidor não confirmou o horário extra.');
        return;
      }
      await onSaved();
    } catch {
      setExtraError('Não foi possível salvar o horário extra. Tente novamente.');
      return;
    }
    setExtraForm(defaultExtraIntervalForm());
    setShowExtraForm(false);
  }

  async function removeExtraInterval(intervalId) {
    await saveAgenda({
      scheduleExtraIntervals: extraIntervals.filter((interval) => interval.id !== intervalId),
    });
  }

  function toggleWeeklyHours() {
    setShowWeeklyHours((current) => !current);
  }

  function toggleBookingIdentity() {
    setShowBookingIdentity((current) => !current);
  }

  function toggleBookingPlans() {
    setShowBookingPlans((current) => !current);
  }

  return (
    <div className="schedule-settings-redesign">
      <section className={`schedule-config-card booking-identity-card ${showBookingIdentity ? 'expanded' : 'collapsed'}`}>
        <div
          className="schedule-config-card-header with-action schedule-toggle-header"
          role="button"
          tabIndex={0}
          onClick={toggleBookingIdentity}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              toggleBookingIdentity();
            }
          }}
        >
          <span className="schedule-config-icon"><Store size={18} /></span>
          <div>
            <h3>Identidade do link</h3>
            <p>
              {showBookingIdentity
                ? 'Edite foto, nome e slogan da pagina publica.'
                : `${bookingForm.bookingDisplayName || barbershop?.name || 'Barbearia'} - ${bookingForm.bookingSlogan || 'Agende seu horario em poucos segundos'}`}
            </p>
          </div>
          <span className="schedule-toggle-indicator">
            {showBookingIdentity ? 'Ocultar' : 'Editar'}
            <ChevronRight size={16} />
          </span>
        </div>

        {showBookingIdentity && (
          <form className="booking-identity-form" onSubmit={submitBookingIdentity}>
            <div className="booking-identity-preview-comparison">
              <article className="booking-preview-device web">
                <span className="booking-preview-label">Versão web</span>
                <div className="booking-preview-web-screen">
                  <div
                    className="booking-preview-web-cover"
                    style={bookingForm.bookingLogoUrl ? { backgroundImage: `url("${bookingForm.bookingLogoUrl}")` } : undefined}
                  >
                    <div className="booking-preview-brand"><BarberProLogoMark /><strong>BarberPro</strong></div>
                    <div className="booking-preview-web-copy">
                      <strong>{bookingForm.bookingDisplayName || barbershop?.name || 'Barbearia'}</strong>
                      <small>{bookingForm.bookingSlogan || 'Agende seu horario em poucos segundos'}</small>
                    </div>
                  </div>
                  <div className="booking-preview-web-content" aria-hidden="true">
                    <i /><i /><i className="wide" /><i /><i />
                  </div>
                </div>
              </article>

              <article className="booking-preview-device mobile">
                <span className="booking-preview-label">Versão mobile</span>
                <div className={`booking-preview-mobile-screen ${bookingForm.bookingMobileLogoUrl ? 'has-cover' : 'no-cover'}`}>
                  {bookingForm.bookingMobileLogoUrl ? (
                    <div className="booking-preview-mobile-cover" style={{ backgroundImage: `url("${bookingForm.bookingMobileLogoUrl}")` }} />
                  ) : null}
                  <div className="booking-preview-profile-logo">
                    {bookingForm.bookingProfileLogoUrl ? (
                      <img src={bookingForm.bookingProfileLogoUrl} alt="Logo da loja" />
                    ) : (
                      <BarberProLogoMark />
                    )}
                  </div>
                  <strong>{bookingForm.bookingDisplayName || barbershop?.name || 'Barbearia'}</strong>
                  <small>{bookingForm.bookingSlogan || 'Agende seu horario em poucos segundos'}</small>
                  <div className="booking-preview-mobile-content" aria-hidden="true"><i /><i /><i /></div>
                </div>
              </article>
            </div>
            <div className="booking-identity-fields">
              <div className="booking-logo-picker">
                <span>Logo da loja</span>
                <div className="booking-logo-picker-actions">
                  <label className="booking-logo-upload">
                    <Upload size={16} />
                    Selecionar imagem
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => handleBookingLogoFile(event.target.files?.[0], 'bookingProfileLogoUrl')}
                    />
                  </label>
                  {bookingForm.bookingProfileLogoUrl && (
                    <button
                      type="button"
                      className="booking-logo-remove"
                      onClick={() => void persistBookingImage('bookingProfileLogoUrl', '')}
                      disabled={bookingImageSaving === 'bookingProfileLogoUrl'}
                    >
                      Remover
                    </button>
                  )}
                </div>
                <small>Formato recomendado: imagem quadrada de 800 x 800 px. Outros tamanhos também são aceitos e serão enquadrados automaticamente.</small>
              </div>
              <div className="booking-logo-picker">
                <span>Foto de capa para PC</span>
                <div className="booking-logo-picker-actions">
                  <label className="booking-logo-upload">
                    <Upload size={16} />
                    Selecionar imagem
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => handleBookingLogoFile(event.target.files?.[0], 'bookingLogoUrl')}
                    />
                  </label>
                  {bookingForm.bookingLogoUrl && (
                    <button
                      type="button"
                      className="booking-logo-remove"
                      onClick={() => void persistBookingImage('bookingLogoUrl', '')}
                      disabled={bookingImageSaving === 'bookingLogoUrl'}
                    >
                      Remover
                    </button>
                  )}
                </div>
                <small>Formato recomendado: imagem vertical de 1200 x 1600 px. Outros tamanhos também são aceitos e serão ajustados ao espaço.</small>
              </div>
              <div className="booking-logo-picker">
                <span>Foto de capa para celular</span>
                <div className="booking-logo-picker-actions">
                  <label className="booking-logo-upload">
                    <Upload size={16} />
                    Selecionar imagem
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => handleBookingLogoFile(event.target.files?.[0], 'bookingMobileLogoUrl')}
                    />
                  </label>
                  {bookingForm.bookingMobileLogoUrl && (
                    <button
                      type="button"
                      className="booking-logo-remove"
                      onClick={() => void persistBookingImage('bookingMobileLogoUrl', '')}
                      disabled={bookingImageSaving === 'bookingMobileLogoUrl'}
                    >
                      Remover
                    </button>
                  )}
                </div>
                <small>Formato recomendado: imagem horizontal de 1600 x 700 px. Outros tamanhos também são aceitos e serão ajustados ao espaço.</small>
              </div>
              <label>
                <span>Nome no agendamento</span>
                <input
                  value={bookingForm.bookingDisplayName}
                  onChange={(event) => setBookingForm({ ...bookingForm, bookingDisplayName: event.target.value })}
                  placeholder={barbershop?.name || 'Nome da barbearia'}
                />
              </label>
              <label>
                <span>Slogan</span>
                <input
                  value={bookingForm.bookingSlogan}
                  onChange={(event) => setBookingForm({ ...bookingForm, bookingSlogan: event.target.value })}
                  placeholder="Ex: Seu estilo, nossa assinatura"
                />
              </label>
              <label className="booking-accent-picker">
                <span>Cor de destaque</span>
                <div className="booking-accent-control">
                  <input
                    type="color"
                    value={bookingForm.bookingAccentColor}
                    onChange={(event) => setBookingForm({ ...bookingForm, bookingAccentColor: event.target.value })}
                    aria-label="Cor de destaque do link"
                  />
                  <strong>{bookingForm.bookingAccentColor}</strong>
                  <button
                    type="button"
                    className="booking-accent-reset"
                    onClick={() => setBookingForm({ ...bookingForm, bookingAccentColor: publicBookingDefaultAccentColor })}
                    disabled={bookingForm.bookingAccentColor === publicBookingDefaultAccentColor}
                  >
                    Restaurar padrão
                  </button>
                </div>
              </label>
            </div>
            {bookingImageSaving && <p className="booking-image-save-status">Salvando imagem...</p>}
            {bookingIdentityError && <Message tone="error">{bookingIdentityError}</Message>}
            {bookingIdentityChanged && (
              <div className="schedule-save-row booking-identity-save">
                <button type="submit" className="schedule-subtle-save">Salvar identidade</button>
              </div>
            )}
          </form>
        )}
      </section>

      <section className="schedule-config-card booking-plans-card locked">
        <div className="schedule-config-card-header with-action schedule-locked-header" aria-disabled="true">
          <span className="schedule-config-icon"><Tag size={18} /></span>
          <div>
            <h3>Planos e promoções</h3>
            <p>Este recurso está em desenvolvimento e será disponibilizado em uma próxima atualização.</p>
          </div>
          <span className="schedule-locked-indicator">
            <Lock size={15} />
            Disponível em breve
          </span>
        </div>


        {bookingPlansAvailable && showBookingPlans && (
          <div className="booking-plans-editor">
            <form className="booking-plan-form" onSubmit={submitBookingPlan}>
              <label>
                <span>Nome do plano</span>
                <input
                  value={bookingPlanForm.title}
                  onChange={(event) => setBookingPlanForm({ ...bookingPlanForm, title: event.target.value })}
                  placeholder="Ex: Plano mensal"
                />
              </label>
              <label>
                <span>Valor ou chamada</span>
                <input
                  value={bookingPlanForm.priceText}
                  onChange={(event) => setBookingPlanForm({ ...bookingPlanForm, priceText: event.target.value })}
                  placeholder="Ex: R$ 99,90/mês"
                />
              </label>
              <label className="booking-plan-description-field">
                <span>Descrição</span>
                <input
                  value={bookingPlanForm.description}
                  onChange={(event) => setBookingPlanForm({ ...bookingPlanForm, description: event.target.value })}
                  placeholder="Ex: 4 cortes por mês com horário preferencial"
                />
              </label>
              <button type="submit" className="schedule-subtle-save">Adicionar plano</button>
            </form>

            {bookingPlansError && <Message tone="error">{bookingPlansError}</Message>}

            {bookingPlans.length > 0 ? (
              <div className="booking-plans-grid editable">
                {bookingPlans.map((plan) => (
                  <article key={plan.id || plan.title}>
                    <span>{plan.priceText || 'Plano'}</span>
                    <strong>{plan.title}</strong>
                    {plan.description && <small>{plan.description}</small>}
                    <button type="button" onClick={() => removeBookingPlan(plan.id)}>Remover</button>
                  </article>
                ))}
              </div>
            ) : (
              <p className="booking-plans-empty">Cadastre pelo menos um plano para esse botão aparecer no link do cliente.</p>
            )}
          </div>
        )}
      </section>
      <section className={`schedule-config-card booking-confirmation-card ${showConfirmationMode ? 'expanded' : 'collapsed'}`}>
        <div
          className="schedule-config-card-header with-action schedule-toggle-header"
          role="button"
          tabIndex={0}
          onClick={() => setShowConfirmationMode((current) => !current)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setShowConfirmationMode((current) => !current);
            }
          }}
        >
          <span className="schedule-config-icon"><Check size={18} /></span>
          <div>
            <h3>Confirmação de agendamentos</h3>
            <p>
              {confirmationMode === 'automatic'
                ? 'Confirma imediatamente e reserva o horário.'
                : 'Você aceita ou recusa cada solicitação recebida.'}
            </p>
          </div>
          <span className="schedule-toggle-indicator">
            {showConfirmationMode ? 'Ocultar' : 'Editar'}
            <ChevronRight size={16} />
          </span>
        </div>

        {showConfirmationMode && (
          <form className="booking-confirmation-form" onSubmit={submitConfirmationMode}>
            <label className={`booking-confirmation-option ${confirmationMode === 'manual' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="bookingConfirmationMode"
                value="manual"
                checked={confirmationMode === 'manual'}
                onChange={() => {
                  confirmationEditingRef.current = true;
                  setConfirmationMode('manual');
                }}
              />
              <span>
                <strong>Confirmação manual</strong>
                <small>Receba a solicitação e escolha entre aceitar ou recusar.</small>
              </span>
            </label>
            <label className={`booking-confirmation-option ${confirmationMode === 'automatic' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="bookingConfirmationMode"
                value="automatic"
                checked={confirmationMode === 'automatic'}
                onChange={() => {
                  confirmationEditingRef.current = true;
                  setConfirmationMode('automatic');
                }}
              />
              <span>
                <strong>Confirmação automática</strong>
                <small>Confirme no ato da reserva, sem abrir o WhatsApp.</small>
              </span>
            </label>
            {confirmationMode !== (barbershop?.bookingConfirmationMode === 'automatic' ? 'automatic' : 'manual') && (
              <div className="schedule-save-row booking-confirmation-save">
                <button type="submit" className="schedule-subtle-save">Salvar configuração</button>
              </div>
            )}
          </form>
        )}
      </section>
      <section className={`schedule-config-card schedule-default-card ${showWeeklyHours ? 'expanded' : 'collapsed'}`}>
        <div
          className="schedule-config-card-header with-action schedule-toggle-header"
          role="button"
          tabIndex={0}
          onClick={toggleWeeklyHours}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              toggleWeeklyHours();
            }
          }}
        >
          <span className="schedule-config-icon"><CalendarClock size={18} /></span>
          <div>
            <h3>Horário de atendimento</h3>
            <p>{showWeeklyHours ? 'Defina horários diferentes para cada dia da semana.' : scheduleWeeklySummary(form.scheduleWeeklyHours)}</p>
          </div>
          <span className="schedule-toggle-indicator">
            {showWeeklyHours ? 'Ocultar' : 'Editar'}
            <ChevronRight size={16} />
          </span>
        </div>

        {showWeeklyHours && (
          <form className={`schedule-week-form ${agendaChanged ? 'changed' : ''}`} onSubmit={submit}>
            <div className="schedule-week-copybar">
              <span>Copiar último horário alterado: <strong>{scheduleWeekConfig.find((day) => day.key === lastEditedScheduleDay)?.label || 'Segunda-feira'}</strong></span>
              <div className="schedule-week-actions">
                <button type="button" className="schedule-outline-action" onClick={applyLastEditedToWeekdays}>Aplicar aos dias úteis</button>
                <button type="button" className="schedule-outline-action" onClick={applyLastEditedToAll}>Aplicar a todos</button>
              </div>
            </div>
            <div className="schedule-week-list">
              {scheduleWeekConfig.map((day) => {
                const dayConfig = form.scheduleWeeklyHours[day.key];
                return (
                  <article key={day.key} className={`schedule-week-row ${dayConfig.enabled ? 'open' : 'closed'}`}>
                    <div className="schedule-week-day">
                      <strong>{day.label}</strong>
                      <small>{dayConfig.enabled ? `${dayConfig.startTime} às ${formatScheduleEndTime(dayConfig.endTime)}` : 'Fechado'}</small>
                    </div>
                    <button
                      type="button"
                      className={`schedule-day-toggle ${dayConfig.enabled ? 'active' : ''}`}
                      onClick={() => updateDay(day.key, { enabled: !dayConfig.enabled })}
                    >
                      {dayConfig.enabled ? 'Aberto' : 'Fechado'}
                    </button>
                    {dayConfig.enabled && (
                      <>
                        <label className="schedule-time-field start">
                          <span>Início</span>
                          <DropdownSelect
                            value={dayConfig.startTime}
                            options={timeOptions}
                            onChange={(startTime) => updateDay(day.key, { startTime })}
                            ariaLabel={`Selecionar início de ${day.label}`}
                          />
                        </label>
                        <label className="schedule-time-field end">
                          <span>Final</span>
                          <DropdownSelect
                            value={dayConfig.endTime}
                            options={endTimeOptions}
                            onChange={(endTime) => updateDay(day.key, { endTime })}
                            ariaLabel={`Selecionar final de ${day.label}`}
                          />
                        </label>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
            <label className="schedule-duration-field">
              <span>Duração dos horários</span>
              <DropdownSelect
                value={form.scheduleSlotMinutes}
                options={[15, 30, 45, 60].map((minutes) => ({
                  value: minutes,
                  label: `${minutes} min`,
                }))}
                onChange={(scheduleSlotMinutes) => {
                  scheduleEditingRef.current = true;
                  setForm({ ...form, scheduleSlotMinutes });
                }}
                ariaLabel="Selecionar duração"
              />
            </label>
            {agendaChanged && (
              <div className="schedule-save-row">
                <button type="submit" className="schedule-subtle-save">Salvar alterações</button>
              </div>
            )}
          </form>
        )}
      </section>

      <section className="schedule-config-card blocked-intervals-section">
        <div className="schedule-config-card-header with-action">
          <span className="schedule-config-icon"><CalendarPlus size={18} /></span>
          <div>
            <h3>Intervalos reservados</h3>
            <p>Bloqueie almoço, folgas, reuniões ou qualquer horário ocupado.</p>
          </div>
          <button
            type="button"
            className={`schedule-outline-action ${showBlockedForm ? 'active' : ''}`}
            onClick={() => setShowBlockedForm((current) => !current)}
          >
            {showBlockedForm ? <X size={15} /> : <Plus size={15} />}
            {showBlockedForm ? 'Fechar' : 'Adicionar intervalo'}
          </button>
        </div>

        {showBlockedForm && (
          <form className="blocked-interval-form" onSubmit={addBlockedInterval}>
            <div className="blocked-period-options">
              {[
                { value: 'daily', label: 'Todos os dias' },
                { value: 'single', label: 'Somente esse dia' },
                { value: 'range', label: 'Período de dias' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={blockedForm.scope === option.value ? 'active' : ''}
                  onClick={() => setBlockedForm({ ...blockedForm, scope: option.value })}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="blocked-interval-fields">
              <label>
                <span>Das</span>
                <input
                  type="time"
                  value={blockedForm.startTime}
                  onChange={(event) => setBlockedForm({ ...blockedForm, startTime: event.target.value })}
                  required
                />
              </label>
              <label>
                <span>Até</span>
                <input
                  type="time"
                  value={blockedForm.endTime}
                  onChange={(event) => setBlockedForm({ ...blockedForm, endTime: event.target.value })}
                  required
                />
              </label>
              <label>
                <span>Descrição</span>
                <input
                  value={blockedForm.note}
                  onChange={(event) => setBlockedForm({ ...blockedForm, note: event.target.value })}
                  placeholder="Ex: almoço, reunião, folga"
                />
              </label>
            </div>
            {blockedForm.scope !== 'daily' && (
              <div className="blocked-date-fields">
                <label>
                  <span>Data inicial</span>
                  <input
                    type="date"
                    value={blockedForm.startDate}
                    onChange={(event) => setBlockedForm({ ...blockedForm, startDate: event.target.value })}
                    required
                  />
                </label>
                {blockedForm.scope === 'range' && (
                  <label>
                    <span>Data final</span>
                    <input
                      type="date"
                      value={blockedForm.endDate}
                      onChange={(event) => setBlockedForm({ ...blockedForm, endDate: event.target.value })}
                      required
                    />
                  </label>
                )}
              </div>
            )}
            <button type="submit" className="schedule-subtle-save">Salvar intervalo</button>
          </form>
        )}

        <div className="blocked-interval-list">
          {blockedIntervals.length === 0 && <p className="empty">Nenhum intervalo reservado.</p>}
          {blockedIntervals.map((interval) => (
            <article key={interval.id} className="blocked-interval-row">
              <span className="blocked-interval-avatar"><CalendarClock size={16} /></span>
              <span className="blocked-interval-info">
                <strong>{interval.note || 'Intervalo reservado'}</strong>
                <small>{blockedIntervalPeriodLabel(interval)}</small>
              </span>
              <em>{interval.startTime} - {interval.endTime}</em>
              <button type="button" onClick={() => removeBlockedInterval(interval.id)} aria-label="Remover intervalo">
                <Trash2 size={17} />
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="schedule-config-card blocked-intervals-section extra-hours-section">
        <div className="schedule-config-card-header with-action">
          <span className="schedule-config-icon"><CalendarPlus size={18} /></span>
          <div>
            <h3>Horários extras</h3>
            <p>Abra datas ou horários que normalmente estariam fechados.</p>
          </div>
          <button
            type="button"
            className={`schedule-outline-action ${showExtraForm ? 'active' : ''}`}
            onClick={() => setShowExtraForm((current) => !current)}
          >
            {showExtraForm ? <X size={15} /> : <Plus size={15} />}
            {showExtraForm ? 'Fechar' : 'Adicionar horário'}
          </button>
        </div>

        {showExtraForm && (
          <form className="blocked-interval-form extra-interval-form" onSubmit={addExtraInterval}>
            <div className="blocked-period-options extra-period-options">
              {[
                { value: 'single', label: 'Somente esse dia' },
                { value: 'range', label: 'Período de dias' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={extraForm.scope === option.value ? 'active' : ''}
                  onClick={() => setExtraForm({ ...extraForm, scope: option.value })}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="blocked-interval-fields">
              <label>
                <span>Das</span>
                <input type="time" value={extraForm.startTime} onChange={(event) => setExtraForm({ ...extraForm, startTime: event.target.value })} required />
              </label>
              <label>
                <span>Até</span>
                <input type="time" value={extraForm.endTime === '23:59' ? '00:00' : extraForm.endTime} onChange={(event) => setExtraForm({ ...extraForm, endTime: event.target.value })} required />
              </label>
              <label>
                <span>Descrição</span>
                <input value={extraForm.note} onChange={(event) => setExtraForm({ ...extraForm, note: event.target.value })} placeholder="Ex: atendimento especial" />
              </label>
            </div>
            <div className="blocked-date-fields">
              <label>
                <span>Data inicial</span>
                <input type="date" value={extraForm.startDate} onChange={(event) => setExtraForm((current) => ({ ...current, startDate: event.target.value, endDate: current.endDate < event.target.value ? event.target.value : current.endDate }))} required />
              </label>
              {extraForm.scope === 'range' && (
                <label>
                  <span>Data final</span>
                  <input type="date" min={extraForm.startDate} value={extraForm.endDate} onChange={(event) => setExtraForm({ ...extraForm, endDate: event.target.value })} required />
                </label>
              )}
            </div>
            {extraError && <p role="alert">{extraError}</p>}
            <button type="submit" className="schedule-subtle-save">Salvar horário extra</button>
          </form>
        )}

        <div className="blocked-interval-list">
          {extraIntervals.length === 0 && <p className="empty">Nenhum horário extra cadastrado.</p>}
          {extraIntervals.map((interval) => (
            <article key={interval.id} className="blocked-interval-row extra-interval-row">
              <span className="blocked-interval-avatar"><CalendarPlus size={16} /></span>
              <span className="blocked-interval-info">
                <strong>{interval.note || 'Horário extra'}</strong>
                <small>{extraIntervalPeriodLabel(interval)}</small>
              </span>
              <em>{interval.startTime} - {formatScheduleEndTime(interval.endTime)}</em>
              <button type="button" onClick={() => removeExtraInterval(interval.id)} aria-label="Remover horário extra">
                <Trash2 size={17} />
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
function CreateProfessional({ onSaved }) {
  const [professional, setProfessional] = useState({
    name: '',
    email: '',
    contact: '',
    password: '',
    commissionValue: 40,
    commissionType: 'percentage',
    color: '#f97316',
  });
  const [error, setError] = useState('');
  const issues = professional.password ? getPasswordIssues(professional.password) : [];

  async function submit(event) {
    event.preventDefault();
    setError('');

    if (issues.length > 0) {
      setError('Complete os requisitos da senha.');
      return;
    }

    const response = await api.post('/professionals', professional);
    if (response.data.error) {
      setError(response.data.error);
      return;
    }
    setProfessional({
      name: '',
      email: '',
      contact: '',
      password: '',
      commissionValue: 40,
      commissionType: 'percentage',
      color: '#f97316',
    });
    onSaved();
  }

  return (
    <div className="panel">
      <SectionTitle eyebrow="Equipe" title="Novo funcionário" compact />
      <form className="stack-form" onSubmit={submit}>
        <input
          placeholder="Nome"
          value={professional.name}
          onChange={(event) =>
            setProfessional({ ...professional, name: event.target.value })
          }
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={professional.email}
          onChange={(event) =>
            setProfessional({ ...professional, email: event.target.value })
          }
          required
        />
        <input
          placeholder="WhatsApp"
          value={professional.contact}
          onChange={(event) =>
            setProfessional({ ...professional, contact: event.target.value })
          }
        />
        <input
          type="password"
          placeholder="Senha inicial"
          value={professional.password}
          onChange={(event) =>
            setProfessional({ ...professional, password: event.target.value })
          }
          required
        />
        {issues.length > 0 && <PasswordRules issues={issues} />}
        <label>
          Comissão
          <div className="percent-field">
            <input
              type="number"
              min="0"
              placeholder="0"
              value={professional.commissionValue}
              onChange={(event) =>
                setProfessional({
                  ...professional,
                  commissionValue: event.target.value,
                })
              }
            />
            <span>%</span>
          </div>
        </label>
        <label>
          Cor
          <input
            type="color"
            value={professional.color}
            onChange={(event) =>
              setProfessional({ ...professional, color: event.target.value })
            }
          />
        </label>
        {error && <Message tone="error">{error}</Message>}
        <button>Adicionar funcionário</button>
      </form>
    </div>
  );
}

function ProfessionalsEditor({ professionals, onSaved }) {
  const employees = professionals.filter((professional) => !professional.ownerUserId);

  async function update(professional, field, value) {
    await api.post(`/professionals/${professional.id}`, {
      ...professional,
      [field]: value,
    });
    onSaved();
  }

  async function remove(professional) {
    await api.post(`/professionals/${professional.id}/delete`);
    onSaved();
  }

  return (
    <div className="panel wide">
      <SectionTitle eyebrow="Perfis" title="Funcionários" compact />
      {employees.length === 0 && (
        <p className="empty">Nenhum funcionário cadastrado ainda.</p>
      )}
      <div className="editable-list">
        {employees.map((professional) => (
          <div className="editable-row" key={professional.id}>
            <label>
              Nome
              <input
                defaultValue={professional.name}
                onBlur={(event) => update(professional, 'name', event.target.value)}
              />
            </label>
            <label>
              E-mail
              <input
                defaultValue={professional.email}
                onBlur={(event) => update(professional, 'email', event.target.value)}
              />
            </label>
            <label>
              Comissão
              <div className="percent-field">
                <input
                  type="number"
                  defaultValue={professional.commissionValue}
                  onBlur={(event) =>
                    update(professional, 'commissionValue', event.target.value)
                  }
                />
                <span>%</span>
              </div>
            </label>
            <label>
              Cor
              <input
                type="color"
                defaultValue={professional.color || '#f97316'}
                onBlur={(event) => update(professional, 'color', event.target.value)}
              />
            </label>
            <button
              className="danger-icon"
              onClick={() => remove(professional)}
              title="Excluir funcionário"
              type="button"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ServicesEditor({ services, onSaved }) {
  const [service, setService] = useState({ name: '', price: 35 });

  async function createService(event) {
    event.preventDefault();
    await api.post('/services', {
      name: service.name,
      priceCents: Math.round(Number(service.price) * 100),
    });
    setService({ name: '', price: 35 });
    onSaved();
  }

  async function removeService(serviceId) {
    await api.post(`/services/${serviceId}/delete`);
    onSaved();
  }

  return (
    <div className="panel">
      <SectionTitle eyebrow="Serviços" title="Tabela" compact />
      <form className="stack-form" onSubmit={createService}>
        <input
          placeholder="Serviço"
          value={service.name}
          onChange={(event) => setService({ ...service, name: event.target.value })}
          required
        />
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Preco"
          value={service.price}
          onChange={(event) => setService({ ...service, price: event.target.value })}
        />
        <button>Adicionar serviço</button>
      </form>
      <div className="services-list">
        {services.map((item) => (
          <div className="service-row" key={item.id}>
            <span className="service-info">
              <span>{item.name}</span>
              <strong>{money(item.priceCents)}</strong>
            </span>
            <button
              className="service-remove-button"
              onClick={() => removeService(item.id)}
              title="Remover serviço"
              type="button"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionTitle({ eyebrow, title, action, compact }) {
  return (
    <div className={compact ? 'section-title compact-title' : 'section-title'}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function PasswordRules({ issues }) {
  return (
    <ul className="password-rules">
      {issues.map((issue) => (
        <li key={issue}>{issue}</li>
      ))}
    </ul>
  );
}

function getPasswordIssues(password) {
  const value = String(password || '');
  const issues = [];

  if (value.length < 8) issues.push('Use pelo menos 8 caracteres.');
  if (!/[A-Za-z]/.test(value)) issues.push('Adicione pelo menos uma letra.');
  if (!/[0-9]/.test(value)) issues.push('Adicione pelo menos um numero.');
  if (!/[^A-Za-z0-9]/.test(value)) issues.push('Adicione pelo menos um símbolo.');

  return issues;
}

function clearSavedSession() {
  try {
    localStorage.removeItem(savedSessionKey);
    sessionStorage.removeItem(temporarySessionKey);
  } catch {
    // Ignora falhas de armazenamento local.
  }
}

function isValidSession(session) {
  return Boolean(
    session &&
    typeof session === 'object' &&
    typeof session.token === 'string' &&
    session.token.length > 20 &&
    session.user &&
    typeof session.user === 'object' &&
    typeof session.user.role === 'string' &&
    typeof session.user.email === 'string'
  );
}

function loadSavedSession() {
  try {
    const currentVersion = localStorage.getItem(appVersionKey);
    if (currentVersion !== appVersion) {
      clearSavedSession();
      localStorage.setItem(appVersionKey, appVersion);
      return null;
    }

    const raw =
      localStorage.getItem(savedSessionKey) ||
      sessionStorage.getItem(temporarySessionKey);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!isValidSession(parsed)) {
      clearSavedSession();
      return null;
    }

    return parsed;
  } catch {
    clearSavedSession();
    return null;
  }
}

function saveSession(session, remember) {
  localStorage.setItem(appVersionKey, appVersion);
  const value = JSON.stringify(session);
  localStorage.removeItem(savedSessionKey);
  sessionStorage.removeItem(temporarySessionKey);

  if (remember) {
    localStorage.setItem(savedSessionKey, value);
    return;
  }

  sessionStorage.setItem(temporarySessionKey, value);
}

function buildReport(appointments) {
  return appointments.reduce(
    (summary, appointment) => ({
      appointmentsCount: summary.appointmentsCount + 1,
      revenueCents: summary.revenueCents + appointment.totalCents,
      commissionCents: summary.commissionCents + appointment.commissionCents,
      netForShopCents: summary.netForShopCents + appointment.netForShopCents,
    }),
    {
      appointmentsCount: 0,
      revenueCents: 0,
      commissionCents: 0,
      netForShopCents: 0,
    },
  );
}

function buildServiceDistribution(appointments) {
  if (appointments.length === 0) {
    return [
      { label: 'Sem vendas', count: 0, percent: 0, displayPercent: 0, color: serviceDistributionColors[4] },
    ];
  }

  const counts = appointments.reduce((acc, appointment) => {
    const name = appointment.serviceName || 'Outros';
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  const entries = Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  const top = entries.slice(0, 4);
  const otherCount = entries.slice(4).reduce((sum, item) => sum + item.count, 0);
  const grouped = otherCount > 0 ? [...top, { label: 'Outros', count: otherCount }] : top;

  return grouped.map((item, index) => ({
    ...item,
    percent: Math.max(1, Math.round((item.count / appointments.length) * 100)),
    displayPercent: Math.round((item.count / appointments.length) * 100),
    color: serviceDistributionColors[index] || serviceDistributionColors[serviceDistributionColors.length - 1],
  }));
}

function normalizeHexColor(value, fallback = publicBookingDefaultAccentColor) {
  const text = String(value || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(text) ? text.toLowerCase() : fallback;
}
function normalizePaymentSettings(settings = {}) {
  return paymentMethodOptions.reduce((acc, method) => {
    const current = settings?.[method.value] || {};
    const fallback = defaultPaymentSettings[method.value];
    acc[method.value] = {
      enabled: current.enabled === undefined ? fallback.enabled : Boolean(current.enabled),
      feePercent: Math.max(0, Number(current.feePercent ?? fallback.feePercent ?? 0)),
    };
    return acc;
  }, {});
}

function paymentMethodIcon(method, size = 18) {
  if (method === 'pix') return <WalletCards size={size} />;
  if (method === 'cash') return <Banknote size={size} />;
  return <CreditCard size={size} />;
}
function buildPaymentDistribution(appointments) {
  const methods = [
    { method: 'cash', label: 'Dinheiro', icon: <Banknote size={18} /> },
    { method: 'credit_card', label: 'Cartão de Crédito', icon: <CreditCard size={18} /> },
    { method: 'pix', label: 'Pix', icon: <WalletCards size={18} /> },
    { method: 'debit_card', label: 'Cartão de Débito', icon: <CreditCard size={18} /> },
  ];
  const totalCents = appointments.reduce((sum, appointment) => sum + (appointment.totalCents || 0), 0);

  return methods.map((method) => {
    const methodTotalCents = appointments
      .filter((appointment) => appointment.paymentMethod === method.method)
      .reduce((sum, appointment) => sum + (appointment.totalCents || 0), 0);

    return {
      ...method,
      totalCents: methodTotalCents,
      percent: totalCents ? Math.round((methodTotalCents / totalCents) * 100) : 0,
    };
  });
}
function buildChartItems(appointments, mode, professionals) {
  const dates = mode === 'week' ? lastNDates(7) : daysInCurrentMonth();

  return dates.map((date, index) => {
    const day = Number(date.slice(8, 10));
    const isLastMonthDay = mode === 'month' && index === dates.length - 1;
    const shouldShowMonthLabel = mode !== 'month' || day % 2 === 1 || isLastMonthDay;
    const items = appointments.filter((appointment) =>
      appointmentDateKey(appointment) === date,
    );
    const report = buildReport(items);
    const segments = professionals
      .map((professional) => {
        const professionalAppointments = items.filter(
          (appointment) => appointment.professionalId === professional.id,
        );
        const professionalReport = buildReport(professionalAppointments);
        return {
          professionalId: professional.id,
          color: professional.color || '#f97316',
          revenueCents: professionalReport.revenueCents,
          commissionCents: professionalReport.commissionCents,
        };
      })
      .filter((segment) => segment.revenueCents > 0);

    return {
      key: date,
      label: mode === 'week' ? weekdayLabel(date) : shouldShowMonthLabel ? String(day) : '',
      segments,
      ...report,
    };
  });
}

function lastNDates(amount) {
  return Array.from({ length: amount }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (amount - 1 - index));
    return toInputDate(date);
  });
}

function daysInCurrentMonth() {
  const now = new Date();
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Array.from({ length: total }, (_, index) =>
    toInputDate(new Date(now.getFullYear(), now.getMonth(), index + 1)),
  );
}

function isDateInRange(date, startDate, endDate) {
  return date >= startDate && date <= endDate;
}

function limitRangeStart(nextStart, currentEnd) {
  const start = new Date(`${nextStart}T00:00:00`);
  const end = new Date(`${currentEnd}T00:00:00`);
  const diff = (end - start) / 86400000;
  if (diff > 90) {
    end.setDate(end.getDate() - 90);
    return toInputDate(end);
  }
  return nextStart;
}

function limitRangeEnd(currentStart, nextEnd) {
  const start = new Date(`${currentStart}T00:00:00`);
  const end = new Date(`${nextEnd}T00:00:00`);
  const diff = (end - start) / 86400000;
  if (diff > 90) {
    start.setDate(start.getDate() + 90);
    return toInputDate(start);
  }
  return nextEnd;
}

function notifyScheduleRequestCreated(barbershopId) {
  if (!barbershopId) return;

  try {
    const key = `barberpro-new-schedule-${barbershopId}`;
    const value = String(Date.now());
    localStorage.setItem(key, value);
    window.dispatchEvent(new CustomEvent('barberpro-new-schedule', { detail: { barbershopId, value } }));
  } catch {
    // Ignora quando o navegador não permite armazenamento local.
  }
}
function buildSupportWhatsAppMessage(user, barbershop) {
  const name = String(user?.name || 'cliente').trim() || 'cliente';
  const shopName = String(barbershop?.name || 'minha barbearia').trim() || 'minha barbearia';
  return `Ola, aqui e ${name} da barbearia ${shopName}. Preciso de suporte para o aplicativo BarberPro.`;
}
function openWhatsAppMessage(contact, message, targetWindow = null) {
  const url = buildWhatsAppUrl(contact, message);
  if (!url) return;

  if (targetWindow) {
    targetWindow.location.href = url;
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

function buildWhatsAppUrl(contact, message) {
  const phone = normalizeWhatsAppPhone(contact);
  if (!phone) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function normalizeWhatsAppPhone(contact) {
  let digits = String(contact || '').replace(/\D/g, '');

  if (digits.startsWith('55')) {
    digits = digits.slice(2);
  }

  if (digits.length !== 10 && digits.length !== 11) {
    return '';
  }

  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) {
    return '';
  }

  return `55${digits}`;
}

function formatWhatsAppInput(value) {
  let digits = String(value || '').replace(/\D/g, '');

  if (digits.startsWith('55') && digits.length > 11) {
    digits = digits.slice(2);
  }

  digits = digits.slice(0, 11);

  if (!digits) return '';
  if (digits.length <= 2) return `(${digits}`;

  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);

  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  if (rest.length <= 8) return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;

  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5, 9)}`;
}

function buildScheduleWhatsAppMessage({ barbershop, draft, startsAt, accepted, status }) {
  const [date, time] = String(startsAt || '').split('T');
  const shopName = barbershop?.name || 'BarberPro';
  const clientName = draft?.clientName || 'tudo bem';
  const serviceName = draft?.serviceName || 'servico';

  if (accepted || status === 'confirmed') {
    return `Ola, ${clientName}! Seu agendamento na ${shopName} foi confirmado para ${formatDate(date)} as ${time}. Servico: ${serviceName}. Ate la!`;
  }

  if (status === 'canceled') {
    return `Ola, ${clientName}! Seu agendamento na ${shopName} para ${formatDate(date)} as ${time} foi cancelado. Se quiser remarcar, pode nos chamar por aqui.`;
  }

  return `Ola, ${clientName}! Infelizmente nao conseguimos confirmar seu agendamento na ${shopName} para ${formatDate(date)} as ${time}. Pode nos chamar por aqui para escolher outro horario?`;
}
function buildAppNotifications({ barbershop, appointments, schedules }) {
  const items = [];
  const todayKey = today();

  const pendingSchedules = schedules
    .filter((schedule) => schedule.status === 'pending')
    .sort((a, b) => scheduleDateTimeKey(b.startsAt).localeCompare(scheduleDateTimeKey(a.startsAt)))
    .slice(0, 3);

  pendingSchedules.forEach((schedule) => {
    const key = scheduleDateTimeKey(schedule.startsAt);
    const [date, time] = key.split('T');
    items.push({
      id: `schedule-${schedule.id}-${schedule.status}`,
      title: 'Novo agendamento solicitado',
      description: `${schedule.clientName || 'Cliente'} pediu horário com ${schedule.professionalName || 'o profissional'} para ${formatDate(date)} às ${time}.`,
      time: date === todayKey ? 'Hoje' : formatDate(date),
      screen: 'schedule',
      tone: 'info',
      icon: <CalendarClock size={20} />,
    });
  });

  const automaticSchedules = schedules
    .filter((schedule) => schedule.status === 'confirmed' && schedule.confirmedAutomatically)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, 3);

  automaticSchedules.forEach((schedule) => {
    const key = scheduleDateTimeKey(schedule.startsAt);
    const [date, time] = key.split('T');
    items.push({
      id: `schedule-${schedule.id}-automatic`,
      title: 'Agendamento confirmado automaticamente',
      description: `${schedule.clientName || 'Cliente'} agendou com ${schedule.professionalName || 'o profissional'} para ${formatDate(date)} às ${time}.`,
      time: date === todayKey ? 'Hoje' : formatDate(date),
      screen: 'schedule',
      tone: 'success',
      icon: <CalendarClock size={20} />,
    });
  });

  return items.slice(0, 6);
}
function today() {
  return toInputDate(new Date());
}

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toInputDate(date);
}

const scheduleWeekConfig = [
  { key: 'monday', label: 'Segunda-feira', shortLabel: 'Seg' },
  { key: 'tuesday', label: 'Terça-feira', shortLabel: 'Ter' },
  { key: 'wednesday', label: 'Quarta-feira', shortLabel: 'Qua' },
  { key: 'thursday', label: 'Quinta-feira', shortLabel: 'Qui' },
  { key: 'friday', label: 'Sexta-feira', shortLabel: 'Sex' },
  { key: 'saturday', label: 'Sábado', shortLabel: 'Sáb' },
  { key: 'sunday', label: 'Domingo', shortLabel: 'Dom' },
];

function defaultScheduleWeeklyHours(barbershop = {}) {
  const startHour = clamp(Number(barbershop?.scheduleStartHour ?? 8), 0, 23);
  const endHour = clamp(Number(barbershop?.scheduleEndHour ?? 18), 0, 23);

  return scheduleWeekConfig.reduce((acc, day) => {
    acc[day.key] = {
      enabled: true,
      startTime: `${String(startHour).padStart(2, '0')}:00`,
      endTime: `${String(endHour).padStart(2, '0')}:00`,
    };
    return acc;
  }, {});
}

function normalizeScheduleWeeklyHours(value, barbershop = {}) {
  const fallback = defaultScheduleWeeklyHours(barbershop);
  const source = value && typeof value === 'object' ? value : {};

  return scheduleWeekConfig.reduce((acc, day) => {
    const current = source[day.key] || fallback[day.key];
    const startTime = normalizeTimeValue(current?.startTime) || fallback[day.key].startTime;
    const normalizedEndTime = normalizeTimeValue(current?.endTime) || fallback[day.key].endTime;
    const endTime = normalizedEndTime === '00:00' ? '23:59' : normalizedEndTime;
    const validRange = scheduleEndTimeToMinutes(endTime) > timeToMinutes(startTime);

    acc[day.key] = {
      enabled: current?.enabled === undefined ? fallback[day.key].enabled : Boolean(current.enabled),
      startTime: validRange ? startTime : fallback[day.key].startTime,
      endTime: validRange ? endTime : fallback[day.key].endTime,
    };
    return acc;
  }, {});
}

function scheduleDayKey(dateKey) {
  const dayIndex = new Date(`${dateKey || today()}T12:00:00`).getDay();
  return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][dayIndex] || 'monday';
}

function getBusinessHoursForDate(barbershop, dateKey) {
  const weeklyHours = normalizeScheduleWeeklyHours(barbershop?.scheduleWeeklyHours, barbershop);
  return weeklyHours[scheduleDayKey(dateKey)] || defaultScheduleWeeklyHours(barbershop).monday;
}

function scheduleWeeklySummary(weeklyHours) {
  const normalized = normalizeScheduleWeeklyHours(weeklyHours);
  const openDays = scheduleWeekConfig.filter((day) => normalized[day.key]?.enabled);
  if (openDays.length === 0) return 'Todos os dias fechados.';

  const first = normalized[openDays[0].key];
  const sameHours = openDays.every((day) => {
    const current = normalized[day.key];
    return current.startTime === first.startTime && current.endTime === first.endTime;
  });

  if (openDays.length === 7 && sameHours) {
    return `Todos os dias, ${first.startTime} às ${formatScheduleEndTime(first.endTime)}.`;
  }

  if (sameHours) {
    return `${openDays.map((day) => day.shortLabel).join(', ')} - ${first.startTime} às ${formatScheduleEndTime(first.endTime)}.`;
  }

  return `${openDays.length} dias configurados com horários diferentes.`;
}
function businessSlots(barbershop, dateKey = today()) {
  const dayHours = getBusinessHoursForDate(barbershop, dateKey);
  const slotMinutes = [15, 30, 45, 60].includes(Number(barbershop?.scheduleSlotMinutes))
    ? Number(barbershop.scheduleSlotMinutes)
    : 60;
  const slotSet = new Set();

  const addRange = (startTime, endTime) => {
    const start = timeToMinutes(startTime);
    const end = Math.max(start, scheduleEndTimeToMinutes(endTime));
    for (let minutes = start; minutes <= Math.min(end, 1439); minutes += slotMinutes) {
      const hour = Math.floor(minutes / 60);
      const minute = minutes % 60;
      slotSet.add(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
  };

  if (dayHours.enabled) addRange(dayHours.startTime, dayHours.endTime);
  matchingExtraIntervals(barbershop, dateKey).forEach((interval) => {
    addRange(interval.startTime, interval.endTime);
  });

  return [...slotSet].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
}

function defaultExtraIntervalForm() {
  const currentDate = today();
  return {
    scope: 'single',
    startDate: currentDate,
    endDate: currentDate,
    startTime: '09:00',
    endTime: '12:00',
    note: 'Atendimento especial',
  };
}

function normalizeScheduleExtraIntervals(intervals = []) {
  if (!Array.isArray(intervals)) return [];
  return intervals.map(normalizeExtraInterval).filter(Boolean);
}

function normalizeExtraInterval(interval) {
  const scope = interval?.scope === 'range' ? 'range' : 'single';
  const startTime = normalizeTimeValue(interval?.startTime);
  const normalizedEndTime = normalizeTimeValue(interval?.endTime);
  const endTime = normalizedEndTime === '00:00' ? '23:59' : normalizedEndTime;
  if (!startTime || !endTime || scheduleEndTimeToMinutes(endTime) <= timeToMinutes(startTime)) return null;

  const startDate = isDateKey(interval?.startDate) ? interval.startDate : today();
  const rawEndDate = scope === 'range' && isDateKey(interval?.endDate) ? interval.endDate : startDate;
  const rangeStart = startDate <= rawEndDate ? startDate : rawEndDate;
  const rangeEnd = startDate <= rawEndDate ? rawEndDate : startDate;

  return {
    id: String(interval?.id || `extra-${Date.now()}`),
    scope,
    startDate: rangeStart,
    endDate: scope === 'range' ? rangeEnd : rangeStart,
    startTime,
    endTime,
    note: String(interval?.note || 'Horário extra').slice(0, 80),
    createdAt: interval?.createdAt || new Date().toISOString(),
  };
}

function matchingExtraIntervals(barbershop, dateKey) {
  return normalizeScheduleExtraIntervals(barbershop?.scheduleExtraIntervals).filter((interval) => (
    interval.scope === 'single'
      ? interval.startDate === dateKey
      : interval.startDate <= dateKey && dateKey <= interval.endDate
  ));
}

function hasExtraHoursForDate(barbershop, dateKey) {
  return matchingExtraIntervals(barbershop, dateKey).length > 0;
}

function extraIntervalsOverlap(first, second) {
  const datesOverlap = first.startDate <= second.endDate && second.startDate <= first.endDate;
  const timesOverlap = timeToMinutes(first.startTime) < scheduleEndTimeToMinutes(second.endTime)
    && timeToMinutes(second.startTime) < scheduleEndTimeToMinutes(first.endTime);
  return datesOverlap && timesOverlap;
}

function extraIntervalPeriodLabel(interval) {
  if (interval.scope === 'single') return `${formatShortDate(interval.startDate)} - Somente esse dia`;
  return `${formatShortDate(interval.startDate)} até ${formatShortDate(interval.endDate)} - Período de dias`;
  }

function defaultBlockedIntervalForm() {
  const currentDate = today();
  return {
    scope: 'daily',
    startDate: currentDate,
    endDate: currentDate,
    startTime: '12:00',
    endTime: '13:00',
    note: 'Intervalo reservado',
  };
}

function normalizeScheduleBlockedIntervals(intervals = []) {
  if (!Array.isArray(intervals)) return [];
  return intervals.map(normalizeBlockedInterval).filter(Boolean);
}

function normalizeBlockedInterval(interval) {
  const scope = ['daily', 'single', 'range'].includes(interval?.scope) ? interval.scope : 'single';
  const startTime = normalizeTimeValue(interval?.startTime);
  const endTime = normalizeTimeValue(interval?.endTime);
  if (!startTime || !endTime || timeToMinutes(endTime) <= timeToMinutes(startTime)) return null;

  const startDate = isDateKey(interval?.startDate) ? interval.startDate : today();
  const endDate = isDateKey(interval?.endDate) ? interval.endDate : startDate;
  const rangeStart = startDate <= endDate ? startDate : endDate;
  const rangeEnd = startDate <= endDate ? endDate : startDate;

  return {
    id: String(interval?.id || `block-${Date.now()}`),
    scope,
    startDate: scope === 'daily' ? '' : rangeStart,
    endDate: scope === 'range' ? rangeEnd : scope === 'single' ? rangeStart : '',
    startTime,
    endTime,
    note: String(interval?.note || 'Intervalo reservado').slice(0, 80),
    createdAt: interval?.createdAt || new Date().toISOString(),
  };
}

function getBlockedIntervalForSlot(startsAt, barbershop) {
  const slotKey = scheduleDateTimeKey(startsAt);
  const date = slotKey.slice(0, 10);
  const time = slotKey.slice(11, 16);
  const slotStart = timeToMinutes(time);
  if (!date || Number.isNaN(slotStart)) return null;

  const slotMinutes = [15, 30, 45, 60].includes(Number(barbershop?.scheduleSlotMinutes))
    ? Number(barbershop.scheduleSlotMinutes)
    : 60;
  const slotEnd = slotStart + slotMinutes;

  return normalizeScheduleBlockedIntervals(barbershop?.scheduleBlockedIntervals).find((interval) => {
    if (!blockedIntervalMatchesDate(interval, date)) return false;
    const blockStart = timeToMinutes(interval.startTime);
    const blockEnd = timeToMinutes(interval.endTime);
    return slotStart < blockEnd && slotEnd > blockStart;
  }) || null;
}

function blockedIntervalMatchesDate(interval, date) {
  if (interval.scope === 'daily') return true;
  if (interval.scope === 'single') return interval.startDate === date;
  return interval.startDate <= date && date <= interval.endDate;
}

function blockedIntervalScopeLabel(interval) {
  return {
    daily: 'Todos os dias',
    single: 'Somente esse dia',
    range: 'Período de dias',
  }[interval.scope] || 'Intervalo';
}

function blockedIntervalPeriodLabel(interval) {
  if (interval.scope === 'daily') return 'Todos os dias';
  if (interval.scope === 'single') return `${formatShortDate(interval.startDate)} - Somente esse dia`;
  return `${formatShortDate(interval.startDate)} até ${formatShortDate(interval.endDate)} - Período de dias`;
}

function normalizeTimeValue(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  const hour = clamp(Number(match[1]), 0, 23);
  const minute = clamp(Number(match[2]), 0, 59);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function timeToMinutes(value) {
  const [hour, minute] = String(value || '').split(':').map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return NaN;
  return hour * 60 + minute;
}

function scheduleEndTimeToMinutes(value) {
  return normalizeTimeValue(value) === '00:00' ? 24 * 60 : timeToMinutes(value);
}

function formatScheduleEndTime(value) {
  return value === '23:59' ? '00:00' : value;
}

function isDateKey(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}

function formatShortDate(dateKey) {
  if (!isDateKey(dateKey)) return '';
  const [year, month, day] = dateKey.split('-');
  return `${day}/${month}/${year}`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function monthStart() {
  const now = new Date();
  return toInputDate(new Date(now.getFullYear(), now.getMonth(), 1));
}

function toInputDate(date) {
  return localDateKey(date);
}

function localDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function localMonthKey(value) {
  return localDateKey(value).slice(0, 7);
}

function previousMonthKey(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  return localMonthKey(new Date(year, month - 2, 1));
}

function getComparableMonthPeriod(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const todayDate = new Date();
  const selectedMonthStart = new Date(year, month - 1, 1);
  const selectedMonthLastDay = new Date(year, month, 0).getDate();
  const isCurrentMonth = localMonthKey(todayDate) === monthKey;
  const comparisonDay = isCurrentMonth
    ? Math.min(todayDate.getDate(), selectedMonthLastDay)
    : selectedMonthLastDay;
  const previousMonthLastDay = new Date(year, month - 1, 0).getDate();
  const previousComparisonDay = Math.min(comparisonDay, previousMonthLastDay);

  return {
    currentEndDate: localDateKey(new Date(selectedMonthStart.getFullYear(), selectedMonthStart.getMonth(), comparisonDay)),
    previousEndDate: localDateKey(new Date(year, month - 2, previousComparisonDay)),
  };
}

function formatMonthLabel(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  if (!year || !month) return monthKey;

  return new Intl.DateTimeFormat('pt-BR', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

function percentageTrend(current, previous) {
  if (!previous && !current) {
    return { value: 0, direction: 'flat' };
  }

  if (!previous && current > 0) {
    return { value: 100, direction: 'up' };
  }

  const change = Math.round(((current - previous) / previous) * 100);
  return {
    value: change,
    direction: change === 0 ? 'flat' : change < 0 ? 'down' : 'up',
  };
}

function formatTrendLabel(trend) {
  if (!trend || trend.direction === 'flat') {
    return '•';
  }

  return `${trend.direction === 'down' ? '▼' : '▲'} ${Math.abs(trend.value)}%`;
}

function appointmentDateKey(appointment) {
  return appointment.businessDate || localDateKey(appointment.createdAt);
}

function paymentStatusLabel(status) {
  return {
    ok: 'Ok',
    near_due: 'Quase vencendo',
    overdue: 'Vencido',
    non_paying: 'Não pagante',
  }[status] || 'Ok';
}

function scheduleDateTimeKey(value) {
  const text = String(value || '');
  if (!text.includes('Z') && text.length >= 16) {
    return text.slice(0, 16);
  }

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) {
    return text.slice(0, 16);
  }

  return `${localDateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes(),
  ).padStart(2, '0')}`;
}

function weekdayLabel(date) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
    .format(new Date(`${date}T12:00:00`))
    .replace('.', '');
}

function weekdayFullLabel(date) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(date);
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function scheduleWeekDays(centerDate) {
  const center = new Date(`${centerDate}T12:00:00`);
  const start = new Date(center);
  start.setDate(center.getDate() - 2);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date: toInputDate(date),
      day: String(date.getDate()).padStart(2, '0'),
      weekday: weekdayLabel(toInputDate(date)).slice(0, 3).toUpperCase(),
    };
  });
}

function monthCalendarDays(selectedDate) {
  const selected = new Date(`${selectedDate}T12:00:00`);
  const monthStartDate = new Date(selected.getFullYear(), selected.getMonth(), 1, 12);
  const gridStart = new Date(monthStartDate);
  gridStart.setDate(monthStartDate.getDate() - monthStartDate.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return {
      date: toInputDate(date),
      day: date.getDate(),
      currentMonth: date.getMonth() === selected.getMonth(),
    };
  });
}

function capitalize(value) {
  const text = String(value || '');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
function initials(value) {
  const parts = String(value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'BP';
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

function clientSlugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'barbearia';
}

function formatDate(date) {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(`${date}T12:00:00`));
}

function timeOnly(date) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

function formatDateTime(value) {
  if (!value) return 'Não registrado';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function money(cents) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format((cents || 0) / 100);
}

function formatCompactMoney(cents) {
  const value = (cents || 0) / 100;

  if (value >= 1000) {
    return `R$ ${new Intl.NumberFormat('pt-BR', {
      maximumFractionDigits: 1,
    }).format(value / 1000)} mil`;
  }

  return `R$ ${new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

function getRevenueChartMaxCents(maxRevenueCents) {
  const maxRevenue = Math.max(0, maxRevenueCents / 100);
  const chartMax = Math.max(300, (Math.floor(maxRevenue / 150) + 1) * 150);
  return chartMax * 100;
}

createRoot(document.getElementById('root')).render(<AppErrorBoundary><App /></AppErrorBoundary>);
