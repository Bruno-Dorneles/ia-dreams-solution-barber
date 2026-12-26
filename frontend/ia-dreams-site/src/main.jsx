import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ArrowDown,
  LogIn,
  ChartNoAxesColumnIncreasing,
  Coins,
  Download,
  Gift,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Code2,
  ExternalLink,
  Building2,
  BookOpen,
  ShoppingCart,
  Globe2,
  Layers3,
  LayoutTemplate,
  Menu,
  MessageCircle,
  MonitorSmartphone,
  MousePointerClick,
  Plug,
  Pencil,
  Scissors,
  Search,
  ShieldCheck,
  Smartphone,
  Send,
  Sparkles,
  Target,
  Users,
  Workflow,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react'
import './styles.css'
import './traffic.css'
import './solutions.css'
import './barberpro.css'

const WHATSAPP = 'https://wa.me/5551997932297'

const whatsappLink = (message) => `${WHATSAPP}?text=${encodeURIComponent(message)}`
const trafficContact = whatsappLink('Olá! Conheci a IA Dreams pelo site e gostaria de uma proposta para gestão de tráfego pago.')
const automationContact = whatsappLink('Olá! Conheci a IA Dreams pelo site e gostaria de uma proposta para automatizar tarefas da minha empresa.')
const projectContact = whatsappLink('Olá! Conheci a IA Dreams pelo site e gostaria de conversar sobre um sistema sob medida para minha empresa.')

const navigate = (path) => {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function Brand({ light = false }) {
  return (
    <button className={`brand ${light ? 'brand--light' : ''}`} onClick={() => navigate('/')} aria-label="Ir para o início">
      {'IA\u00A0DREAMS'}
    </button>
  )
}

function Header({ dark = false, service = '', contact = whatsappLink('Olá! Quero conversar sobre um projeto com a IA Dreams.') }) {
  const [open, setOpen] = useState(false)
  const goHomeSection = (id) => {
    setOpen(false)
    if (window.location.pathname !== '/') {
      navigate('/')
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80)
      return
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header className={`site-header ${dark ? 'site-header--dark' : ''}`}>
      <Brand light={dark} />
      <nav className={`desktop-nav ${open ? 'desktop-nav--open' : ''}`} aria-label="Navegação principal">
        <button aria-current={!service && !dark ? 'page' : undefined} onClick={() => goHomeSection('inicio')}>Início</button>
        <button onClick={() => goHomeSection('projetos')}>Sites</button>
        <button aria-current={service === 'barberpro' ? 'page' : undefined} onClick={() => { setOpen(false); navigate('/produtos/barberpro') }}>BarberPro</button>
        <button aria-current={service === 'trafego-pago' ? 'page' : undefined} onClick={() => { setOpen(false); navigate('/trafego-pago') }}>Tráfego Pago</button>
        <button aria-current={service === 'automacoes' ? 'page' : undefined} onClick={() => { setOpen(false); navigate('/automacoes') }}>Automações</button>
        <a className="nav-mobile-contact" href={contact} target="_blank" rel="noreferrer">
          Fale com a IA Dreams <ArrowUpRight size={16} />
        </a>
      </nav>
      <a className={`header-cta ${dark ? 'header-cta--light' : ''}`} href={contact} target="_blank" rel="noreferrer">
        Fale com a IA Dreams
        <ArrowUpRight size={16} />
      </a>
      <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Fechar menu' : 'Abrir menu'}>
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}

function BarberDashboard({ compact = false }) {
  return (
    <div className={`dashboard ${compact ? 'dashboard--compact' : ''}`} aria-label="Prévia ilustrativa do painel BarberPro">
      <aside className="dashboard__sidebar">
        <div className="dashboard__mini-brand"><Scissors size={15} /> <span>BarberPro</span></div>
        <span className="dashboard__nav-item dashboard__nav-item--active"><BarChart3 size={13} /> Visão geral</span>
        <span className="dashboard__nav-item"><CalendarDays size={13} /> Agenda</span>
        <span className="dashboard__nav-item"><Users size={13} /> Clientes</span>
        <span className="dashboard__nav-item"><CircleDollarSign size={13} /> Financeiro</span>
      </aside>
      <div className="dashboard__content">
        <div className="dashboard__topline"><span>Visão geral</span><span className="dashboard__avatar">BP</span></div>
        <div className="dashboard__welcome">Boa tarde.<small>Acompanhe sua barbearia hoje.</small></div>
        <div className="dashboard__stats">
          <div><CalendarDays size={15} /><strong>Agenda</strong><small>Próximos horários</small></div>
          <div><Users size={15} /><strong>Equipe</strong><small>Profissionais</small></div>
          <div><BarChart3 size={15} /><strong>Financeiro</strong><small>Fechamento</small></div>
        </div>
        <div className="dashboard__chart">
          {[32, 48, 39, 67, 54, 82, 71, 91].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
        </div>
      </div>
    </div>
  )
}

function BeautyPreview() {
  return (
    <div className="beauty-preview" aria-label="Prévia conceitual do futuro produto para beleza">
      <div className="beauty-preview__bar"><Sparkles size={15} /><span>BeautyPro</span><b>Em desenvolvimento</b></div>
      <div className="beauty-preview__body">
        <span>Agenda</span>
        <div className="beauty-preview__appointments">
          <i /><i /><i /><i />
        </div>
        <div className="beauty-preview__stats"><span>Clientes</span><span>Serviços</span><span>Financeiro</span></div>
      </div>
    </div>
  )
}

function ProductSystem() {
  return (
    <div className="hero-sites-composition" aria-label="Sites profissionais desenvolvidos pela IA Dreams">
      <div className="hero-site hero-site--barber">
        <BrowserPreview image="/assets/hero-barbearia-conceito.png" headline="Site da Barbearia Conceito" />
      </div>
      <div className="hero-site hero-site--architecture">
        <BrowserPreview image="/assets/hero-atelier-nogueira.png" headline="Site do Atelier Nogueira Arquitetura" />
      </div>
      <div className="hero-site hero-site--hotel">
        <BrowserPreview image="/assets/hero-vila-serrana.png" headline="Site do Hotel Vila Serrana" />
      </div>
    </div>
  )
}

const solutions = [
  { icon: MonitorSmartphone, title: 'Sites profissionais', text: 'Sites sob medida, modernos, responsivos e focados em resultados.', target: 'sites' },
  { icon: Code2, title: 'Sistemas e aplicativos', text: 'Soluções personalizadas para digitalizar e otimizar seus processos.', path: '/solucoes' },
  { icon: BarChart3, title: 'Tráfego pago', text: 'Campanhas estratégicas no Google e nas redes sociais para atrair clientes.', path: '/trafego-pago' },
  { icon: Zap, title: 'Automações e integrações', text: 'Integrações que economizam tempo e aumentam a produtividade.', path: '/automacoes' },
]

const siteTypes = [
  { key: 'institucional', title: 'Site institucional', icon: Building2, example: 'Clínica Lume Odontologia',
    text: 'Apresenta sua empresa e facilita o primeiro contato com quem procura seus serviços.',
    features: ['Apresentação da equipe', 'Serviços em destaque', 'Agendamento de consultas'] },
  { key: 'landing', title: 'Landing page', icon: Layers3, example: 'Solare Energia Solar',
    text: 'Uma página de campanha que apresenta uma oferta e convida o visitante a dar o próximo passo.',
    features: ['Benefícios da oferta', 'Simulação de economia', 'Pedido de orçamento'] },
  { key: 'loja', title: 'E-commerce', icon: ShoppingCart, example: 'Loja de móveis Casa Noma',
    text: 'Uma loja virtual onde seu cliente pode comprar e pagar sem sair do site.',
    features: ['Vitrine de produtos', 'Carrinho e pagamento', 'Cálculo de frete'] },
  { key: 'catalogo', title: 'Catálogo e cardápio', icon: BookOpen, example: 'Pizzaria Forno Alto',
    text: 'Seu cliente consulta os produtos e preços no site e faz o pedido pelo WhatsApp.',
    features: ['Categorias de produtos', 'Fotos, descrições e preços', 'Pedido pelo WhatsApp'] },
  { key: 'personalizado', title: 'Projeto personalizado', icon: Code2, example: 'Pousada Serra Alta',
    text: 'Um site com funções sob medida para o seu negócio, como reservas online para uma pousada.',
    features: ['Consulta de disponibilidade', 'Seleção de datas e hóspedes', 'Reserva pelo site'] },
]

const conceptProjects = [
  { title: 'Barbearia', headline: 'Barbearia moderna com experiência completa.', theme: 'barber', image: '/assets/project-barbearia.png' },
  { title: 'Construção e reforma', headline: 'Construção e reforma com qualidade e segurança.', theme: 'architecture', image: '/assets/site-institucional.png' },
  { title: 'Restaurante', headline: 'Restaurante com sabor e experiência.', theme: 'food', image: '/assets/site-catalogo.png' },
  { title: 'Clínica e saúde', headline: 'Cuidado e saúde para o seu bem-estar.', theme: 'health', image: '/assets/project-clinica.png' },
  { title: 'Loja e catálogo', headline: 'Produtos selecionados com qualidade e praticidade.', theme: 'store', image: '/assets/project-loja.png' },
  { title: 'Hotel e pousada', headline: 'Uma experiência de hospedagem que começa pelo site.', theme: 'hotel', image: '/assets/project-hotel.png' },
]

function BrowserPreview({ theme = 'architecture', headline = 'Seu negócio na internet com mais credibilidade.', compact = false, image = '' }) {
  return (
    <div className={`browser-preview browser-preview--${theme} ${compact ? 'browser-preview--compact' : ''}`}>
      <div className="browser-preview__chrome"><i /><i /><i /><span /></div>
      {image ? <img className="browser-preview__image" src={image} alt={`Conceito visual: ${headline}`} /> : <>
        <div className="browser-preview__nav"><b>Seu Negócio</b><small>Início &nbsp; Sobre &nbsp; Serviços &nbsp; Contato</small></div>
        <div className="browser-preview__body"><strong>{headline}</strong><p>Uma presença profissional para valorizar sua empresa e gerar oportunidades.</p><button>Conheça mais</button></div>
      </>}
    </div>
  )
}

function ProjectMarquee() {
  const trackRef = useRef(null)
  const drag = useRef(null)
  const [copies, setCopies] = useState(2)

  useEffect(() => {
    const track = trackRef.current
    const group = track.firstElementChild
    const viewport = track.parentElement
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let offset = 0
    let width = 0
    let frame
    let previous

    const move = distance => {
      if (!width) return
      offset = ((offset + distance) % width + width) % width
      track.style.transform = `translate3d(${-offset}px, 0, 0)`
    }
    const resize = () => {
      width = group.offsetWidth
      if (!width) return
      setCopies(Math.ceil(viewport.clientWidth / width) + 1)
      move(0)
    }
    const animate = time => {
      if (previous != null && !drag.current) move(Math.min(time - previous, 64) * width / 45000)
      previous = time
      frame = requestAnimationFrame(animate)
    }
    const updateMotion = () => {
      cancelAnimationFrame(frame)
      previous = null
      if (!motion.matches) frame = requestAnimationFrame(animate)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(group)
    observer.observe(viewport)
    resize()
    motion.addEventListener('change', updateMotion)
    updateMotion()
    const onMove = event => {
      if (drag.current?.id !== event.pointerId) return
      move(drag.current.x - event.clientX)
      drag.current.x = event.clientX
    }
    const onKey = event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      move((event.key === 'ArrowLeft' ? -1 : 1) * width / conceptProjects.length)
    }
    viewport.addEventListener('pointermove', onMove)
    viewport.addEventListener('keydown', onKey)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', updateMotion)
      viewport.removeEventListener('pointermove', onMove)
      viewport.removeEventListener('keydown', onKey)
    }
  }, [])

  const startDrag = event => {
    if (event.button !== 0 || drag.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX }
  }
  const endDrag = event => {
    if (drag.current?.id === event.pointerId) drag.current = null
  }

  return (
    <div className="projects-marquee" role="region" tabIndex={0}
      aria-label="Projetos demonstrativos. Arraste ou use as setas do teclado para explorar."
      onPointerDown={startDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
      onLostPointerCapture={endDrag} onDragStart={event => event.preventDefault()}>
      <div className="project-track" ref={trackRef}>
        {Array.from({ length: copies }, (_, index) => (
          <div className="project-group" key={index} aria-hidden={index > 0}>
            {conceptProjects.map(project => (
              <article className="concept-project" key={project.title}>
                <BrowserPreview theme={project.theme} headline={project.headline} image={project.image} />
                <strong>{project.title} <ArrowUpRight size={15} /></strong>
                <small>Conceito demonstrativo</small>
              </article>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function HomePage() {
  const [activeSite, setActiveSite] = useState(() => siteTypes.findIndex(site => site.key === 'loja'))
  const selectedSite = siteTypes[activeSite]
  const [projectsOpen, setProjectsOpen] = useState(true)
  const [openFaq, setOpenFaq] = useState(-1)
  const faqs = [
    ['Quanto tempo leva para o site ficar pronto?', 'O prazo depende do tamanho e das necessidades do projeto. Depois do briefing, apresentamos um cronograma claro para criação, validação e publicação.'],
    ['O site funciona bem no celular?', 'Sim. Todos os sites são desenvolvidos para funcionar em celulares, tablets e computadores.'],
    ['Posso solicitar alterações depois da entrega?', 'Sim. Ajustes e evoluções podem ser combinados conforme a necessidade do seu negócio.'],
    ['Vocês também cuidam do domínio e da publicação?', 'Sim. Podemos orientar ou executar a configuração do domínio, hospedagem e publicação.'],
    ['O site já vem preparado para campanhas?', 'Sim. A estrutura pode receber Google Ads, Meta Ads, Analytics e eventos de conversão.'],
    ['É possível integrar WhatsApp e formulários?', 'Sim. Criamos caminhos de contato e medimos as ações mais importantes do visitante.'],
    ['Vocês oferecem suporte após a publicação?', 'Sim. O formato de acompanhamento e manutenção é definido na proposta de cada projeto.'],
    ['O site é realmente meu?', 'As condições de propriedade, hospedagem e manutenção ficam descritas com clareza na proposta e no contrato.'],
  ]

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main className="home-page home-page--reference">
      <Header />
      <section className="reference-hero sales-hero" id="inicio">
        <div className="reference-hero__copy reveal">
          <p className="eyebrow">SITES PROFISSIONAIS PARA NEGÓCIOS REAIS</p>
          <h1>Sites profissionais<br />para empresas<br /><em>crescerem.</em></h1>
          <p>Criamos sites modernos, rápidos e preparados para apresentar sua empresa, gerar confiança e transformar visitas em oportunidades.</p>
          <div className="hero-actions">
            <a className="button button--primary" href={whatsappLink('Olá! Conheci a IA Dreams pelo site e quero solicitar uma proposta para criação de um site.')} target="_blank" rel="noreferrer">Solicitar uma proposta <ArrowUpRight size={16} /></a>
            <button className="reference-text-link reference-text-button" onClick={() => scrollTo('projetos')}>Ver sites desenvolvidos</button>
          </div>
        </div>
        <div className="reference-hero__visual reveal reveal--delay"><ProductSystem /></div>
      </section>

      <section className="reference-solutions sales-solutions" id="solucoes">
        <div className="reference-section-title reference-section-title--light"><h2>O que fazemos</h2><p className="sales-solutions__lead">Tecnologia para o seu negócio crescer.</p></div>
        <div className="reference-solutions__grid">
          {solutions.map(({ icon: Icon, title, text }) => (
            <button className="reference-solution-card" key={title} onClick={() => solutions.find((item) => item.title === title)?.target ? scrollTo('sites') : navigate(solutions.find((item) => item.title === title)?.path)}>
              <Icon size={30} strokeWidth={1.7} />
              <h3>{title}</h3>
              <p>{text}</p><ArrowUpRight className="reference-solution-card__arrow" size={18} />
            </button>
          ))}
        </div>
      </section>

      <section className="comparison-section comparison-section--ownership separated-section">
        <header className="ownership-heading"><p className="eyebrow">REDES SOCIAIS NÃO SÃO UM ESPAÇO PRÓPRIO</p><h2>Sua empresa não pode depender <em>apenas das redes sociais.</em></h2><p>Instagram e Facebook são canais importantes, mas o alcance, as regras e o acesso ao público pertencem às plataformas. Com um site profissional, sua empresa conquista um endereço próprio, mais credibilidade e controle sobre seus resultados.</p></header>
        <div className="ownership-stage">
          <div className="ownership-social ownership-social--left"><span>Apenas redes sociais</span><div className="social-profile-preview"><div><i /><i /><i /></div><strong /><small /><small /><small /><footer>♡　○　▽　　　　　　▢</footer></div><small>Dependência do algoritmo</small></div>
          <div className="ownership-browser"><span><Check size={14} /> Presença digital profissional</span><BrowserPreview image="/assets/site-institucional.png" headline="Site institucional profissional" /></div>
          <div className="ownership-social ownership-social--right"><span>Perfil em outra plataforma</span><div className="social-profile-preview"><div><i /><i /><i /></div><strong /><small /><small /><small /><footer>♡　○　▽　　　　　　▢</footer></div><small>Menos controle e autonomia</small></div>
        </div>
        <div className="ownership-benefits"><article><ShieldCheck /><div><strong>Mais credibilidade</strong><p>Uma presença profissional para fortalecer sua marca.</p></div></article><article><BarChart3 /><div><strong>Mais oportunidades</strong><p>Transforme visitantes em contatos e novos negócios.</p></div></article><article><Layers3 /><div><strong>Controle e autonomia</strong><p>Seu conteúdo, seus dados e seus resultados.</p></div></article></div>
      </section>

      <section className="sites-section separated-section" id="sites">
        <div className="sites-section__intro">
          <p className="eyebrow">SOLUÇÕES EM SITES</p>
          <h2>Conheça os tipos de site que criamos.</h2>
        </div>
        <div className="site-tabs" role="tablist" aria-label="Tipos de site">
          {siteTypes.map(({ key, title, icon: Icon }, index) => (
            <button key={key} type="button" role="tab" id={`site-tab-${key}`}
              aria-selected={activeSite === index} tabIndex={activeSite === index ? 0 : -1}
              aria-controls="site-example" onClick={() => setActiveSite(index)}
              onKeyDown={event => {
                const next = {
                  ArrowRight: (index + 1) % siteTypes.length,
                  ArrowLeft: (index + siteTypes.length - 1) % siteTypes.length,
                  Home: 0, End: siteTypes.length - 1,
                }[event.key]
                if (next === undefined) return
                event.preventDefault()
                event.currentTarget.parentElement.children[next].focus()
                setActiveSite(next)
              }}>
              <Icon aria-hidden="true" />{title}
            </button>
          ))}
        </div>
        <div className="site-example" role="tabpanel" id="site-example" tabIndex={0}
          aria-labelledby={`site-tab-${selectedSite.key}`}>
          <img className="site-example__devices" src={`/assets/formatos/${selectedSite.key}.png`}
            width="1536" height="1024" alt={`${selectedSite.example}: exemplo de ${selectedSite.title.toLowerCase()} no notebook e no celular`} />
          <div className="site-example__copy">
            <h3>{selectedSite.title}</h3>
            <p>{selectedSite.text}</p>
            <ul>{selectedSite.features.map(feature => (
              <li key={feature}><Check aria-hidden="true" />{feature}</li>
            ))}</ul>
          </div>
        </div>
      </section>

      <section className="projects-section separated-section" id="projetos">
        <div className="projects-heading"><div><p className="eyebrow">PROJETOS</p><h2>Explore possibilidades para o seu negócio.</h2><p>Conheça conceitos que mostram como um site profissional pode apresentar, valorizar e fortalecer sua empresa.</p></div><button onClick={() => setProjectsOpen(!projectsOpen)}>{projectsOpen ? 'Ocultar projetos' : 'Explorar projetos'} <ChevronDown className={projectsOpen ? 'rotate-180' : ''} /></button></div>
        {projectsOpen && <ProjectMarquee />}
      </section>

      <section className="ads-process separated-section" id="trafego">
        <div className="ads-section">
          <div className="ads-section__copy"><h2>Preparado para <em>Google Ads e Meta Ads.</em></h2><p>Seu site pronto para receber tráfego pago, acompanhar resultados e medir conversões com as principais ferramentas.</p><ul><li><Check /> Integração com Google Ads e Meta Ads (Facebook e Instagram)</li><li><Check /> Configuração de Analytics (análise de visitas e comportamento)</li><li><Check /> Rastreamento de conversões (contatos, orçamentos e vendas)</li></ul></div>
          <div className="ads-badges"><span className="google-badge">G</span><b>Google Ads</b><span className="meta-badge">∞</span><b>Meta Ads</b><BarChart3 /><b>Analytics</b></div>
          <img className="analytics-laptop-image" src="/assets/ads-analytics-laptop.png" alt="Notebook exibindo painel de resultados de campanhas digitais" />
        </div>
        <div className="build-process">
          <div className="build-process__heading"><h2>Do planejamento à <em>publicação.</em></h2><p>Um processo simples, claro e acompanhado de perto por nossa equipe.</p></div>
          <div className="build-process__steps">
            <article><span><LayoutTemplate /></span><div><h3>1. Planejamento</h3><p>Entendemos seu negócio, objetivos e necessidades.</p></div></article>
            <article><span><WandSparkles /></span><div><h3>2. Criação</h3><p>Desenvolvemos o design e a estrutura do seu site.</p></div></article>
            <article><span><Code2 /></span><div><h3>3. Desenvolvimento</h3><p>Colocamos tudo em prática com qualidade, segurança e alta performance.</p></div></article>
            <article><span><ArrowUpRight /></span><div><h3>4. Publicação</h3><p>Seu site no ar, pronto para atrair clientes e gerar resultados.</p></div></article>
          </div>
        </div>
      </section>

      <section className="home-faq separated-section"><div><p className="eyebrow">DÚVIDAS FREQUENTES</p><h2>Antes de começar.</h2><p>Respostas para as principais dúvidas sobre a criação do seu site.</p></div><div className="home-faq__list">{faqs.map(([question,answer],index)=><article className={openFaq===index?'home-faq__item home-faq__item--open':'home-faq__item'} key={question}><button onClick={()=>setOpenFaq(openFaq===index?-1:index)}><span>{String(index+1).padStart(2,'0')}. &nbsp;{question}</span><ChevronDown /></button><p>{answer}</p></article>)}</div>
      </section>

      <section className="reference-cta" id="empresa">
        <div><h2>Vamos criar o site que sua empresa precisa?</h2><p>Conte sua ideia e receba uma proposta personalizada para o seu negócio.</p></div>
        <a className="button button--light" href={whatsappLink('Olá! Conheci a IA Dreams pelo site e quero solicitar uma proposta para criação de um site.')} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Solicitar uma proposta no WhatsApp <ArrowUpRight size={16}/></a>
      </section>
      <Footer />
    </main>
  )
}

const barberBenefits = [
  { icon: CalendarDays, title: 'Agenda online', text: 'Receba pedidos de horário e organize a agenda de cada barbeiro.' },
  { icon: ChartNoAxesColumnIncreasing, title: 'Controle financeiro', text: 'Acompanhe os atendimentos, o faturamento e o caixa da barbearia.' },
  { icon: Coins, title: 'Comissões', text: 'Confira quanto cada profissional tem a receber pelos serviços prestados.' },
  { icon: Users, title: 'Gestão da equipe', text: 'Cadastre barbeiros, defina permissões e acompanhe o desempenho.' },
]

const barberQuestions = [
  [Download, 'Preciso instalar o aplicativo?', 'Não. Você pode usar o BarberPro pelo navegador do celular ou do computador.'],
  [Gift, 'Como funciona o teste grátis?', 'Peça o teste pelo WhatsApp. A IA Dreams configura sua conta e acompanha seus primeiros passos. Você tem 14 dias para experimentar o BarberPro.'],
  [Users, 'Posso cadastrar minha equipe?', 'Sim. Você cadastra os profissionais, define os acessos de cada pessoa e acompanha os atendimentos e as comissões.'],
]

function TrialLink({ children = 'Testar grátis por 14 dias' }) {
  const link = whatsappLink('Olá! Conheci o BarberPro pelo site da IA Dreams e quero testar o aplicativo na minha barbearia.')
  return <a className="bp-action" href={link} target="_blank" rel="noreferrer">{children} <ArrowUpRight aria-hidden="true" /></a>
}

function BarberProPage() {
  return (
    <main className="home-page home-page--reference">
      <Header service="barberpro" contact={whatsappLink('Olá! Quero saber mais sobre o BarberPro para minha barbearia.')} />
      <div className="bp">
        <section className="bp-hero">
          <div className="bp-wrap">
            <div className="bp-intro">
              <p className="bp-label"><Scissors aria-hidden="true" /> BarberPro</p>
              <h1>Sua barbearia organizada do agendamento ao fechamento.</h1>
              <p>Controle agenda, caixa e comissões em um único aplicativo.</p>
              <div className="bp-actions">
                <a className="bp-action bp-login" href="https://www.iadreams.com.br/apps/barberpro/">
                  <LogIn aria-hidden="true" /> Entrar no BarberPro
                </a>
                <TrialLink />
              </div>
              <a className="bp-more" href="#como-funciona">Ver como funciona <ArrowDown size={19} /></a>
            </div>
            <img src="/assets/bp-gestao.jpg" alt="Exemplo do painel financeiro do BarberPro no notebook e da agenda no celular" fetchPriority="high" />
          </div>
        </section>
        <section id="recursos" className="bp-wrap bp-resources">
          <h2>O dia a dia da sua barbearia em uma só tela.</h2>
          <div>
            {barberBenefits.map(({ icon: Icon, title, text }) => (
              <article key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </section>
        <section id="como-funciona" className="bp-booking">
          <div className="bp-wrap">
            <img src="/assets/bp-horarios.jpg" alt="Exemplo da página de agendamento com horários disponíveis para um corte de cabelo" loading="lazy" />
            <div>
              <p className="bp-label">Agendamento online</p>
              <h2>Seu cliente escolhe o horário pelo link.</h2>
              <p>Compartilhe o link no Instagram ou WhatsApp. O cliente não precisa baixar o aplicativo.</p>
              <ul>
                {['Página com sua marca', 'Escolha do profissional', 'Solicitação de horário'].map(item => <li key={item}><Check aria-hidden="true" />{item}</li>)}
              </ul>
            </div>
          </div>
        </section>
        <section className="bp-wrap bp-offer">
          <div id="plano">
            <h2>Um plano para sua barbearia.</h2>
            <p>R$ 29,90<small>/mês</small></p>
            <TrialLink />
          </div>
          <div id="duvidas">
            <h2>Dúvidas frequentes</h2>
            {barberQuestions.map(([Icon, question, answer]) => (
              <details key={question}>
                <summary><Icon aria-hidden="true" />{question}<ChevronDown aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="bp-end">
          <div className="bp-wrap">
            <div>
              <h2>Vamos organizar sua barbearia?</h2>
              <a className="bp-action" href={whatsappLink('Olá! Quero saber mais sobre o BarberPro para minha barbearia.')} target="_blank" rel="noreferrer"><MessageCircle />Falar no WhatsApp <ArrowUpRight /></a>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  )
}

const sampleSchedule = [
  ['09:00', 'Corte de cabelo'],
  ['10:00', 'Corte e barba'],
  ['11:00', 'Corte de cabelo'],
  ['14:00', 'Barba'],
]

function SolutionWindows() {
  return (
    <div className="solution-windows" aria-hidden="true">
      <div className="solution-window window-contacts">
        <strong>Contatos</strong>
        {['Ana Martins', 'Bruno Rocha', 'Camila Lima', 'Rafael Ferreira'].map(name =>
          <span key={name}><Users />{name}</span>
        )}
      </div>
      <div className="solution-window window-finance">
        <strong>Financeiro</strong>
        <div>{[27,43,31,49,63,54,78,95].map((value,i) => <i key={i} style={{height:value + '%'}} />)}</div>
        <span>Entradas e saídas</span>
      </div>
      <div className="solution-window window-schedule">
        <strong><CalendarDays /> Agendamentos</strong>
        <div>
          <b>Janeiro</b><b>Terça, 21 de janeiro</b>
          <div className="window-days">{Array.from({length:31},(_,i) => <span key={i}>{i+1}</span>)}</div>
          <div className="window-slots">{sampleSchedule.map(([time,service]) =>
            <span key={time}>{time}<b>{service}</b></span>
          )}</div>
        </div>
      </div>
    </div>
  )
}

function SolutionsPage() {
  return (
    <main className="home-page home-page--reference solutions-page">
      <Header service="solucoes" contact={projectContact} />
      <section className="solutions-intro">
        <div>
          <p className="eyebrow">Sistemas e aplicativos</p>
          <h1>Soluções para o dia a dia da sua empresa.</h1>
          <p>Conheça o BarberPro para barbearias ou fale com a gente sobre um sistema sob medida para sua empresa.</p>
          <div className="solutions-links">
            <a href="#aplicativos" className="button button--dark">Ver o BarberPro <ArrowDown size={17} /></a>
            <a href={projectContact} target="_blank" rel="noreferrer">Falar sobre meu projeto <ArrowUpRight size={16} /></a>
          </div>
        </div>
        <SolutionWindows />
      </section>
      <section className="solutions-apps" id="aplicativos">
        <div>
          <p className="eyebrow">Aplicativo da IA Dreams</p>
          <h2><Scissors aria-hidden="true" /> BarberPro</h2>
          <p>Gestão para barbearias.</p>
          <ul>
            <li><Check aria-hidden="true" /> Agendamentos online</li>
            <li><Check aria-hidden="true" /> Controle financeiro</li>
            <li><Check aria-hidden="true" /> Comissões da equipe</li>
          </ul>
          <a className="button button--light" href="/produtos/barberpro">Conhecer o BarberPro <ArrowUpRight size={17} /></a>
        </div>
        <img src="/assets/barberpro-devices.png" alt="Painel do BarberPro no notebook e no celular" />
      </section>
      <section className="solutions-custom">
        <img src="/assets/solucoes-pedidos.png" width="1536" height="1024" loading="lazy" alt="Painel de gestão de pedidos no notebook e no celular, com pedidos recebidos, em preparo e enviados" />
        <div>
          <p className="eyebrow">Projetos sob medida</p>
          <h2>Precisa de um sistema próprio?</h2>
          <p>Criamos sistemas e aplicativos para a sua rotina.</p>
          <ul>
            <li><Layers3 /> Gestão de pedidos e estoque</li>
            <li><Users /> Área do cliente</li>
            <li><CalendarDays /> Reservas e agendamentos</li>
          </ul>
        </div>
      </section>
      <section className="traffic-contact">
        <h2>Vamos conversar sobre o seu negócio?</h2>
        <a className="button button--light" href={projectContact} target="_blank" rel="noreferrer">
          <MessageCircle size={19} /> Falar no WhatsApp <ArrowUpRight size={17} />
        </a>
      </section>
      <footer className="traffic-footer"><Brand /></footer>
    </main>
  )
}

const campaignSteps = [
  [Target, 'Estratégia', 'Definimos o público, a oferta e quanto investir em cada canal.'],
  [Pencil, 'Criação', 'Criamos os textos e as imagens dos anúncios para a sua campanha.'],
  [Send, 'Publicação', 'Configuramos o acompanhamento dos contatos e colocamos os anúncios no ar.'],
  [BarChart3, 'Otimização', 'Comparamos os anúncios e ajustamos o orçamento conforme o custo por contato.'],
]

function CampaignReport() {
  return (
    <figure className="campaign-report">
      <figcaption>Exemplo de relatório</figcaption>
      <svg viewBox="0 0 460 190" aria-hidden="true">
        <defs>
          <linearGradient id="campaign-fill" x2="0" y2="1">
            <stop stopColor="#377cff" stopOpacity=".24" />
            <stop offset="1" stopColor="#377cff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path stroke="#e8edf6" d="M0 20H460M0 65H460M0 110H460M0 155H460"/>
        <path fill="url(#campaign-fill)" d="M0 130 Q65 98 105 107 T200 84 T290 66 T380 42 T454 22 V155 H0Z"/>
        <path fill="none" stroke="#2563eb" strokeWidth="3" d="M0 130 Q65 98 105 107 T200 84 T290 66 T380 42 T454 22"/>
        <circle cx="454" cy="22" r="5" fill="#2563eb"/>
        {['Semana 1','Semana 2','Semana 3','Semana 4'].map((label,i) =>
          <text key={label} x={i*128+6} y="179" fontSize="13" fill="#565e70">{label}</text>
        )}
      </svg>
    </figure>
  )
}

function ServicePage({ service, contact, eyebrow, title, description, image, alt, stepsTitle, steps, closing, children }) {
  const [channels, results] = React.Children.toArray(children)
  return (
    <main className="home-page home-page--reference traffic-page">
      <Header service={service} contact={contact} />
      <section className="traffic-hero">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
          <a className="button button--dark" href={contact} target="_blank" rel="noreferrer">
            <MessageCircle size={20} /> Quero uma proposta <ArrowUpRight size={17} />
          </a>
        </div>
        <img src={image} alt={alt} />
      </section>
      {channels}
      <section className="traffic-steps">
        <h2>{stepsTitle}</h2>
        <ol>{steps.map(([Icon,step,detail],index) => (
          <li key={step}>
            <Icon aria-hidden="true" />
            <span>0{index + 1}</span>
            <h3>{step}</h3>
            <p>{detail}</p>
          </li>
        ))}</ol>
      </section>
      {results}
      <section className="traffic-contact">
        <h2>{closing}</h2>
        <a className="button button--light" href={contact} target="_blank" rel="noreferrer">
          <MessageCircle size={19} /> Falar no WhatsApp <ArrowUpRight size={17} />
        </a>
      </section>
      <footer className="traffic-footer"><Brand /></footer>
    </main>
  )
}

function TrafficPage() {
  return (
    <ServicePage service="trafego-pago" contact={trafficContact} eyebrow="Gestão de tráfego pago"
      title="Anúncios que geram conversas no WhatsApp."
      description="Criamos e acompanhamos campanhas no Google, Instagram e Facebook para atrair clientes para sua empresa."
      image="/assets/trafego-casa-noma.png"
      alt="Exemplo de anúncio da Casa Noma no Instagram e no Google, seguido de uma pergunta sobre o sofá pelo WhatsApp"
      stepsTitle="Como cuidamos das campanhas" steps={campaignSteps} closing="Vamos planejar sua campanha?">
      <section className="traffic-channels">
        <h2>Onde sua empresa pode anunciar</h2>
        <div>
          <article>
            <svg viewBox="0 0 72 68" aria-hidden="true">
              <path d="M12 55L36 13" stroke="#fbbc04" strokeWidth="21" strokeLinecap="round" />
              <path d="M36 13L60 55" stroke="#4285f4" strokeWidth="21" strokeLinecap="round" />
              <circle cx="12" cy="55" r="10.5" fill="#34a853" />
            </svg>
            <div><h3>Google Ads</h3><p>Apareça quando alguém procura o que você vende.</p></div>
          </article>
          <article>
            <svg viewBox="0 0 96 68" aria-hidden="true">
              <path d="M48 32C37 14 31 7 24 7C13 7 6 31 6 46C6 61 19 67 29 55C41 40 56 7 70 7C82 7 90 29 90 46C90 63 77 65 68 56C62 50 55 42 48 32Z" fill="none" stroke="#1683ff" strokeWidth="10"/>
            </svg>
            <div><h3>Meta Ads</h3><p>Mostre sua oferta no Instagram e no Facebook.</p></div>
          </article>
        </div>
      </section>
      <section className="traffic-results">
        <CampaignReport />
        <div>
          <h2>O que você acompanha</h2>
          <ul>{['Investimento em anúncios','Contatos recebidos','Custo por contato'].map(label =>
            <li key={label}><Check aria-hidden="true" />{label}</li>
          )}</ul>
          <p>A verba dos anúncios é separada do valor da gestão.</p>
        </div>
      </section>
    </ServicePage>
  )
}

const automationSteps = [
  [Search, 'Diagnóstico', 'Identificamos as tarefas que se repetem e as ferramentas que sua equipe já usa.'],
  [Workflow, 'Planejamento', 'Definimos o que inicia cada tarefa e quando uma pessoa precisa assumir o atendimento.'],
  [Plug, 'Integração', 'Conectamos os sistemas e testamos o processo com sua equipe antes de ativá-lo.'],
  [BarChart3, 'Acompanhamento', 'Revisamos os registros e ajustamos as regras quando surgem exceções.'],
]

function AutomationPage() {
  return (
    <ServicePage service="automacoes" contact={automationContact} eyebrow="Automações e integrações"
      title="Menos tarefas repetidas. Mais tempo para atender."
      description="Conectamos seu WhatsApp, sua agenda e seus sistemas para registrar pedidos, confirmar horários e enviar lembretes."
      image="/assets/automacoes-agenda.png"
      alt="Exemplo de conversa no WhatsApp de uma barbearia: o cliente escolhe as 16h, a agenda registra a reserva e um lembrete é programado."
      stepsTitle="Como criamos sua automação" steps={automationSteps} closing="Qual tarefa você quer automatizar?">
      <section className="traffic-channels">
        <h2>O que sua empresa pode automatizar</h2>
        <div>
          <article>
            <MessageCircle color="#25d366" strokeWidth={1.6} aria-hidden="true" />
            <div><h3>Atendimento</h3><p>Responda dúvidas frequentes e encaminhe pedidos de orçamento para a pessoa certa.</p></div>
          </article>
          <article>
            <Plug color="#528aff" strokeWidth={1.6} aria-hidden="true" />
            <div><h3>Cadastro de clientes</h3><p>Envie os dados do formulário do site direto para a planilha ou o sistema de vendas.</p></div>
          </article>
        </div>
      </section>
      <section className="traffic-results">
        <figure className="campaign-report booking-example">
          <figcaption>Exemplo de agendamento</figcaption>
          <ol>
            <li><MessageCircle aria-hidden="true" />Cliente solicita um horário</li>
            <li><CalendarDays aria-hidden="true" />Agenda mostra os horários livres</li>
            <li><Check aria-hidden="true" />Cliente escolhe e confirma a reserva</li>
            <li><Send aria-hidden="true" />WhatsApp envia o lembrete</li>
          </ol>
        </figure>
        <div>
          <h2>O que fica nas mãos da sua equipe</h2>
          <ul>{['Definir horários e regras de reserva', 'Escolher quando enviar lembretes', 'Assumir a conversa quando necessário'].map(label =>
            <li key={label}><Check aria-hidden="true" />{label}</li>
          )}</ul>
          <p>Antes da proposta, verificamos quais integrações seus sistemas permitem e se há custos adicionais de uso.</p>
        </div>
      </section>
    </ServicePage>
  )
}

function Footer({ dark = false }) {
  return <footer className={`footer ${dark ? 'footer--dark' : ''}`}><Brand light={dark} /><span>Sites profissionais para negócios reais.</span><nav><button onClick={() => navigate('/')}>Início</button><button onClick={() => navigate('/#projetos')}>Sites</button><button onClick={() => navigate('/produtos/barberpro')}>BarberPro</button><button onClick={() => navigate('/trafego-pago')}>Tráfego Pago</button><button onClick={() => navigate('/automacoes')}>Automações</button><a href="#">Privacidade</a><a href={whatsappLink('Olá! Quero falar com a IA Dreams.')} target="_blank" rel="noreferrer">WhatsApp</a></nav><small>© {new Date().getFullYear()} IA Dreams. Todos os direitos reservados.</small></footer>
}

function App() {
  const [path, setPath] = useState(window.location.pathname.replace(/\/$/, '') || '/')
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname.replace(/\/$/, '') || '/')
    window.addEventListener('popstate', onChange)
    return () => window.removeEventListener('popstate', onChange)
  }, [])

  useEffect(() => {
    if (path === '/solucoes') {
      document.title = 'Soluções em sistemas e aplicativos | IA Dreams'
      return
    }
    if (path === '/automacoes') {
      document.title = 'Automações e integrações | IA Dreams'
      return
    }
    if (path === '/trafego-pago') {
      document.title = 'Gestão de tráfego pago | IA Dreams'
      return
    }
    document.title = path === '/produtos/barberpro' ? 'BarberPro — Gestão para barbearias | IA Dreams' : 'IA Dreams — Tecnologia para negócios reais'
  }, [path])

  if (path === '/solucoes') return <SolutionsPage />
  if (path === '/automacoes') return <AutomationPage />
  if (path === '/trafego-pago') return <TrafficPage />
  return path === '/produtos/barberpro' ? <BarberProPage /> : <HomePage />
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
