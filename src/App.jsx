import { useState, useEffect, useRef } from 'react'
import './App.css'
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import KeyboardReturnIcon from '@mui/icons-material/KeyboardReturn'
import Header from './components/Header'
import JornadaInput from './components/JornadaInput'
import TimeInput from './components/TimeInput'
import Resultado from './components/Resultado'
import PreferenciasModal from './components/PreferenciasModal'
import Historico from './components/Historico'
import MensagemDiaria from './components/MensagemDiaria'
import CardNovidade from './components/CardNovidade'
import SextouModal from './components/SextouModal'
import Polaroid from './components/Polaroid'
import NotaPost from './components/NotaPost'
import SpotifyWidget from './components/SpotifyWidget'
import CountdownFerias from './components/CountdownFerias'
import { trocarCodigoPorToken, spotifyConectado } from './utils/spotify'
import { toMinutes, fromMinutes } from './utils/time'
import { getAlertas } from './utils/alertas'

const PREFS_DEFAULT = { salvarDados: true, jornadaPadrao: '08:48', tolerancia: 10, notificarFim: false, tema: 'escuro', cor: 'roxo', polaroids: 0, wallpaper: null, ferias: { ativo: false, inicio: '', fim: '' } }

function migrarPolaroids() {
	if (localStorage.getItem('polaroids-migradas')) return []
	const novas = []
	const rotates = [-4, 3, 3, -5]
	for (let i = 1; i <= 4; i++) {
		const src = localStorage.getItem(`polaroid-${i}`)
		const legenda = localStorage.getItem(`polaroid-legenda-${i}`) ?? ''
		if (src) {
			novas.push({ id: Date.now() + i, tipo: 'polaroid', src, legenda, rotate: rotates[i - 1], x: 60 + i * 30, y: 100 + i * 20 })
			localStorage.removeItem(`polaroid-${i}`)
			localStorage.removeItem(`polaroid-legenda-${i}`)
		}
	}
	if (novas.length) localStorage.setItem('polaroids-migradas', '1')
	return novas
}

function loadNotas() {
	try {
		const salvas = JSON.parse(localStorage.getItem('notas-post')) ?? []
		const migradas = migrarPolaroids()
		const prefs = loadPrefs()
		const fimFerias = prefs.ferias?.fim ? new Date(prefs.ferias.fim + 'T23:59:59') : null
		const todas = [...salvas, ...migradas].filter(n =>
			n.tipo !== 'countdown' || !fimFerias || new Date() <= fimFerias
		)
		if (migradas.length || todas.length !== salvas.length) {
			localStorage.setItem('notas-post', JSON.stringify(todas))
		}
		return todas
	} catch { return [] }
}
function loadPrefs() {
	try { return { ...PREFS_DEFAULT, ...JSON.parse(localStorage.getItem('preferencias')) } }
	catch { return PREFS_DEFAULT }
}

function Relogio() {
	const [hora, setHora] = useState(() => new Date().toLocaleTimeString('pt-BR'))
	useEffect(() => {
		const id = setInterval(() => setHora(new Date().toLocaleTimeString('pt-BR')), 1000)
		return () => clearInterval(id)
	}, [])
	return <span className="text-md font-bold tabular-nums text-white/70 tracking-widest">{hora}</span>
}

export default function App() {
	const [tab, setTab] = useState('calculadora')
	const [jornada, setJornada] = useState(() => localStorage.getItem('jornada') ?? loadPrefs().jornadaPadrao)
	const [entrada, setEntrada] = useState(() => localStorage.getItem('entrada') ?? '')
	const [almoco, setAlmoco] = useState(() => localStorage.getItem('almoco') ?? '')
	const [retorno, setRetorno] = useState(() => localStorage.getItem('retorno') ?? '')
	const [saida, setSaida] = useState('00:00')
	const [faltam, setFaltam] = useState({ horas: 0, minutos: 0 })
	const [alertas, setAlertas] = useState([])
	const [prefs, setPrefs] = useState(loadPrefs)
	const [modalAberta, setModalAberta] = useState(false)
	const [historico, setHistorico] = useState(() => {
		try { return JSON.parse(localStorage.getItem('historico')) ?? [] }
		catch { return [] }
	})
	const [notas, setNotas] = useState(loadNotas)
	const [spotifyOk, setSpotifyOk] = useState(spotifyConectado)
	const [larguraTela, setLarguraTela] = useState(window.innerWidth)
	const [saidaReal, setSaidaReal] = useState('')
	const [tick, setTick] = useState(0)
	const [pendingCountdown, setPendingCountdown] = useState(false)

	const notificadoRef = useRef(true)
	const autoRegistradoRef = useRef(false)
	const saidaRealRef = useRef(saidaReal)
	const saidaRef = useRef(saida)
	const jornadaRef = useRef(jornada)
	const entradaRef = useRef(entrada)
	const almocoRef = useRef(almoco)
	const retornoRef = useRef(retorno)
	const historicoRef = useRef(historico)

	useEffect(() => { saidaRealRef.current = saidaReal }, [saidaReal])
	useEffect(() => { saidaRef.current = saida }, [saida])
	useEffect(() => { jornadaRef.current = jornada }, [jornada])
	useEffect(() => { entradaRef.current = entrada }, [entrada])
	useEffect(() => { almocoRef.current = almoco }, [almoco])
	useEffect(() => { retornoRef.current = retorno }, [retorno])
	useEffect(() => { historicoRef.current = historico }, [historico])

	function salvarNotas(novas) {
		setNotas(novas)
		localStorage.setItem('notas-post', JSON.stringify(novas))
	}
	function novaNote(tipo = 'checklist') {
		const base = {
			id: Date.now(), tipo,
			x: Math.min(window.innerWidth - 240, 80 + notas.length * 24),
			y: Math.min(window.innerHeight - 300, 100 + notas.length * 24),
		}
		const extra = tipo === 'polaroid'
			? { src: null, legenda: '', rotate: [-4, 3, -3, 4][notas.length % 4] }
			: tipo === 'countdown'
			? {}
			: { titulo: '', linhas: [{ id: Date.now(), texto: '', feito: false }], texto: '' }
		salvarNotas([...notas, { ...base, ...extra }])
	}

	// processar callback OAuth do Spotify
	useEffect(() => {
		const params = new URLSearchParams(window.location.search)
		const code = params.get('code')
		if (!code) return
		window.history.replaceState({}, '', '/')
		trocarCodigoPorToken(code).then(() => setSpotifyOk(true))
	}, [])

	useEffect(() => {
		function onResize() { setLarguraTela(window.innerWidth) }
		window.addEventListener('resize', onResize)
		return () => window.removeEventListener('resize', onResize)
	}, [])

	const widgetsVisiveis = larguraTela >= 1155

	function salvarPrefs(novasPrefs) {
		setPrefs(novasPrefs)
		localStorage.setItem('preferencias', JSON.stringify(novasPrefs))
		setJornada(novasPrefs.jornadaPadrao)
		if (novasPrefs.notificarFim && Notification.permission === 'default') Notification.requestPermission()
		setModalAberta(false)
		if (pendingCountdown && novasPrefs.ferias?.ativo && !notas.some(n => n.tipo === 'countdown')) {
			novaNote('countdown')
		}
		setPendingCountdown(false)
	}

	function registrarPonto() {
		if (!entrada || !almoco || !retorno) return
		const agora = new Date()
		const saidaFinal = saidaReal || `${agora.getHours().toString().padStart(2, '0')}:${agora.getMinutes().toString().padStart(2, '0')}`
		const hoje = agora.toLocaleDateString('pt-BR')
		const jornadaMins = toMinutes(jornada)
		const intervaloMins = toMinutes(retorno) - toMinutes(almoco)
		const trabalhadoMins = toMinutes(saidaFinal) - toMinutes(entrada) - Math.max(0, intervaloMins)
		const extraMins = trabalhadoMins - jornadaMins
		const novo = { data: hoje, entrada, saida: saidaFinal, saidaEstimada: saida, almoco, retorno, extraMins, jornada }
		const atualizado = [...historico, novo]
		setHistorico(atualizado)
		localStorage.setItem('historico', JSON.stringify(atualizado))
	}

	function registrarPontoAuto() {
		const _entrada = entradaRef.current
		const _almoco = almocoRef.current
		const _retorno = retornoRef.current
		const _saida = saidaRef.current
		const _saidaReal = saidaRealRef.current
		const _jornada = jornadaRef.current
		const _historico = historicoRef.current
		if (!_entrada || !_almoco || !_retorno) return
		const hoje = new Date()
		hoje.setDate(hoje.getDate() - 1)
		const dataOntem = hoje.toLocaleDateString('pt-BR')
		const jaRegistrado = _historico.some(r => r.data === dataOntem)
		if (jaRegistrado || autoRegistradoRef.current) return
		autoRegistradoRef.current = true
		const saidaFinal = _saidaReal || _saida
		const jornadaMins = toMinutes(_jornada)
		const intervaloMins = toMinutes(_retorno) - toMinutes(_almoco)
		const trabalhadoMins = toMinutes(saidaFinal) - toMinutes(_entrada) - Math.max(0, intervaloMins)
		const extraMins = trabalhadoMins - jornadaMins
		const novo = { data: dataOntem, entrada: _entrada, saida: saidaFinal, saidaEstimada: _saida, almoco: _almoco, retorno: _retorno, extraMins, jornada: _jornada }
		const atualizado = [..._historico, novo]
		setHistorico(atualizado)
		localStorage.setItem('historico', JSON.stringify(atualizado))
	}

	useEffect(() => {
		if (!entrada || !almoco || !retorno) return
		if (toMinutes(saida) < toMinutes(entrada)) return
		const agora = new Date()
		const meiaNoire = new Date(agora)
		meiaNoire.setHours(24, 0, 0, 0)
		const msAteMeiaNoite = meiaNoire - agora
		const id = setTimeout(() => {
			registrarPontoAuto()
			;['entrada', 'almoco', 'retorno'].forEach(k => localStorage.removeItem(k))
			setEntrada(''); setAlmoco(''); setRetorno('')
			autoRegistradoRef.current = false
		}, msAteMeiaNoite)
		return () => clearTimeout(id)
	}, [entrada, almoco, retorno])

	useEffect(() => {
		localStorage.setItem('jornada', jornada)
		localStorage.setItem('entrada', entrada)
		localStorage.setItem('almoco', almoco)
		localStorage.setItem('retorno', retorno)
	}, [jornada, entrada, almoco, retorno])

	useEffect(() => {
		if (!entrada || !almoco || !retorno) {
			setSaida('00:00')
			setFaltam({ horas: 0, minutos: 0 })
			setAlertas([])
			return
		}
		const jornadaMins = toMinutes(jornada)
		const intervaloMins = toMinutes(retorno) - toMinutes(almoco)
		const saidaMins = toMinutes(entrada) + jornadaMins + Math.max(0, intervaloMins)
		setSaida(fromMinutes(saidaMins % (24 * 60)))
		function atualizar() {
			const agora = new Date()
			const agoraMins = agora.getHours() * 60 + agora.getMinutes()
			const diff = saidaMins - agoraMins
			setFaltam({ horas: Math.max(0, Math.floor(diff / 60)), minutos: Math.max(0, diff % 60) })
			setAlertas(getAlertas(entrada, almoco, retorno, jornada, saidaMins, agoraMins))
			setTick(t => t + 1)
		}
		atualizar()
		const id = setInterval(atualizar, 60000)
		return () => clearInterval(id)
	}, [jornada, entrada, almoco, retorno])

	useEffect(() => {
		if (!prefs.notificarFim || !entrada || !almoco || !retorno) return
		const { horas, minutos } = faltam
		const saidaMins = toMinutes(saida)
		const entradaMins = toMinutes(entrada)
		const total = saidaMins - entradaMins
		const agora = new Date()
		const agoraMins = agora.getHours() * 60 + agora.getMinutes()
		const progresso = total > 0 ? Math.min(100, Math.max(0, ((agoraMins - entradaMins) / total) * 100)) : 0
		if (horas === 0 && minutos === 0 && Math.round(progresso) === 100) {
			if (notificadoRef.current) return
			notificadoRef.current = true
			const notify = () => new Notification('Dora', { body: 'Sua jornada acabou! Hora de bater o ponto. 🎉' })
			if (Notification.permission === 'granted') notify()
			else if (Notification.permission !== 'denied') Notification.requestPermission().then(p => p === 'granted' && notify())
		} else {
			notificadoRef.current = false
		}
	}, [faltam, prefs.notificarFim, entrada])

	return (
		<div data-cor={prefs.cor} style={{
				backgroundColor: prefs.tema === 'claro' ? 'var(--c-bg-light, #f0f0f5)' : 'var(--c-bg, #0d0f1a)',
				...(prefs.wallpaper && { backgroundImage: `url(${prefs.wallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed', backgroundColor: 'transparent' })
			}} className={`min-h-screen text-white flex flex-col${prefs.tema === 'claro' ? ' light' : ''}${prefs.wallpaper ? ' wallpaper-active' : ''}`}>
		<Header onAbrirPrefs={() => setModalAberta(true)} tab={tab} onTab={setTab} onNovaNote={(tipo) => {
				if (tipo === 'countdown' && !prefs.ferias?.ativo) { setPendingCountdown(true); setModalAberta(true); return }
				novaNote(tipo)
			}} temCountdown={notas.some(n => n.tipo === 'countdown')} wallpaper={prefs.wallpaper} />
			<main className={`flex-1 flex justify-center p-6 ${tab === 'banco' ? 'items-start' : 'items-center'}`}>
				{tab === 'calculadora' ? (
					<div className="w-full max-w-5xl flex items-center justify-center gap-6">
						<div className="w-full max-w-2xl flex flex-col gap-4 shrink-0">
						<div className="flex items-center justify-center gap-3">
							<p className="text-sm text-white/30 uppercase">
								{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
							</p>
							<span className="text-white/20">·</span>
							<Relogio />
						</div>
						{prefs.ferias?.ativo && prefs.ferias.inicio && prefs.ferias.fim && (() => {
						const hoje = new Date(); hoje.setHours(0,0,0,0)
						const inicio = new Date(prefs.ferias.inicio)
						const fim = new Date(prefs.ferias.fim)
						if (hoje < inicio || hoje > fim) return null
						return (
							<div className="animate-card flex items-center justify-center gap-2 px-4 py-2 rounded-2xl text-sm font-medium" style={{ background: 'color-mix(in srgb, var(--accent) 15%, transparent)', border: '1px solid var(--accent)', color: 'var(--accent-light, #c084fc)', animationDelay: '0ms' }}>
								🏖️ Você está de férias até {prefs.ferias.fim.split('-').reverse().join('/')}
							</div>
						)
					})()}
					<div className="animate-card" style={{ animationDelay: '0ms' }}><MensagemDiaria /></div>
						<div className="animate-card bg-[#161827] rounded-3xl p-6 flex flex-col gap-4 drop-shadow-2xl" style={{ animationDelay: '80ms', boxShadow: '0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.02)' }}>
							<JornadaInput value={jornada} onAbrirPrefs={() => setModalAberta(true)} />
							<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
								<TimeInput label="Entrada" icon={<MeetingRoomIcon fontSize="small" />} value={entrada} onChange={setEntrada} />
								<TimeInput label="Almoço" icon={<RestaurantIcon fontSize="small" />} value={almoco} onChange={setAlmoco} />
								<TimeInput label="Retorno" icon={<KeyboardReturnIcon fontSize="small" />} value={retorno} onChange={setRetorno} />
							</div>
							<Resultado
								saida={saida}
								entrada={entrada}
								almoco={almoco}
								retorno={retorno}
								saidaReal={saidaReal}
								onSaidaReal={setSaidaReal}
								faltam={faltam}
								alertas={alertas}
								jornada={jornada}
								tick={tick}
								jaRegistradoHoje={historico.some(r => r.data === new Date().toLocaleDateString('pt-BR'))}
								onRegistrar={() => {
									registrarPonto()
									setSaidaReal(''); setEntrada(''); setAlmoco(''); setRetorno(''); setSaida('00:00'); setFaltam({ horas: 0, minutos: 0 })
									;['entrada', 'almoco', 'retorno'].forEach(k => localStorage.removeItem(k))
									setTab('banco')
								}}
								onLimpar={() => {
									setSaidaReal('')
									setEntrada(''); setAlmoco(''); setRetorno(''); setSaida('00:00'); setFaltam({ horas: 0, minutos: 0 })
									;['entrada', 'almoco', 'retorno'].forEach(k => localStorage.removeItem(k))
								}}
							/>
						</div>
						</div>
					</div>
				) : (
					<Historico
						registros={historico}
						jornadaPadrao={prefs.jornadaPadrao}
						ferias={prefs.ferias}
						onAdicionarRegistro={(novo) => {
							setHistorico(prev => {
								const atualizado = [...prev, novo]
								localStorage.setItem('historico', JSON.stringify(atualizado))
								return atualizado
							})
						}}
						onLimparHistorico={() => { setHistorico([]); localStorage.removeItem('historico') }}
						onExcluirRegistro={(idx) => {
							setHistorico(prev => {
								const atualizado = prev.filter((_, i) => i !== idx)
								localStorage.setItem('historico', JSON.stringify(atualizado))
								return atualizado
							})
						}}
						onEditarRegistro={(idx, atualizado) => {
							setHistorico(prev => {
								const novo = [...prev]
								novo[idx] = atualizado
								localStorage.setItem('historico', JSON.stringify(novo))
								return novo
							})
						}}
						onImportarRegistros={(novos) => {
							setHistorico(prev => {
								const datasNovas = new Set(novos.map(r => r.data))
								const atualizado = [...prev.filter(r => !datasNovas.has(r.data)), ...novos]
								atualizado.sort((a, b) => a.data.split('/').reverse().join('') > b.data.split('/').reverse().join('') ? 1 : -1)
								localStorage.setItem('historico', JSON.stringify(atualizado))
								return atualizado
							})
						}}
					/>
				)}
			</main>
			{tab === 'calculadora' && widgetsVisiveis && spotifyOk && <SpotifyWidget bloqueado={modalAberta} tema={prefs.tema} cor={prefs.cor} />}
			{tab === 'calculadora' && widgetsVisiveis && notas.map(nota => nota.tipo === 'polaroid' ? (
				<Polaroid
					key={nota.id}
					nota={nota}
					bloqueado={modalAberta}
					onChange={atualizada => salvarNotas(notas.map(n => n.id === atualizada.id ? atualizada : n))}
					onRemover={() => salvarNotas(notas.filter(n => n.id !== nota.id))}
				/>
			) : nota.tipo === 'countdown' ? (
				<CountdownFerias
					key={nota.id}
					nota={nota}
					ferias={prefs.ferias}
					bloqueado={modalAberta}
					onChange={atualizada => salvarNotas(notas.map(n => n.id === atualizada.id ? atualizada : n))}
					onRemover={() => salvarNotas(notas.filter(n => n.id !== nota.id))}
				/>
			) : (
				<NotaPost
					key={nota.id}
					nota={nota}
					bloqueado={modalAberta}
					onChange={atualizada => salvarNotas(notas.map(n => n.id === atualizada.id ? atualizada : n))}
					onRemover={() => salvarNotas(notas.filter(n => n.id !== nota.id))}
				/>
			))}
			<CardNovidade />
			<SextouModal />
			{modalAberta && <PreferenciasModal prefs={prefs} onSalvar={salvarPrefs} onFechar={() => setModalAberta(false)} />}
		</div>
	)
}
