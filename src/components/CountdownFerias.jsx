import { useRef, useState, useEffect } from 'react'
import CloseIcon from '@mui/icons-material/Close'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import BeachAccessIcon from '@mui/icons-material/BeachAccess'

const HEADER_HEIGHT = 65

function calcularCountdown(fimISO) {
	const agora = new Date()
	const fim = new Date(fimISO)
	fim.setHours(23, 59, 59, 999)
	const diff = fim - agora
	if (diff <= 0) return null
	const dias = Math.floor(diff / (1000 * 60 * 60 * 24))
	const horas = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
	const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
	const segundos = Math.floor((diff % (1000 * 60)) / 1000)
	return { dias, horas, minutos, segundos }
}

function formatarData(iso) {
	if (!iso) return ''
	const [a, m, d] = iso.split('-')
	return `${d}/${m}/${a}`
}

export default function CountdownFerias({ nota, ferias, onChange, onRemover, bloqueado = false }) {
	const [arrastando, setArrastando] = useState(false)
	const [hover, setHover] = useState(false)
	const [tick, setTick] = useState(0)
	const offsetRef = useRef({ x: 0, y: 0 })
	const ref = useRef()

	useEffect(() => {
		const id = setInterval(() => setTick(t => t + 1), 1000)
		return () => clearInterval(id)
	}, [])

	function iniciarArrasto(e) {
		if (bloqueado) return
		e.preventDefault()
		const clientX = e.touches ? e.touches[0].clientX : e.clientX
		const clientY = e.touches ? e.touches[0].clientY : e.clientY
		offsetRef.current = { x: clientX - nota.x, y: clientY - nota.y }
		setArrastando(true)
	}

	useEffect(() => {
		if (!arrastando) return
		function mover(e) {
			const clientX = e.touches ? e.touches[0].clientX : e.clientX
			const clientY = e.touches ? e.touches[0].clientY : e.clientY
			const W = ref.current?.offsetWidth ?? 220
			const H = ref.current?.offsetHeight ?? 160
			const x = Math.min(window.innerWidth - W, Math.max(0, clientX - offsetRef.current.x))
			const y = Math.min(window.innerHeight - H, Math.max(HEADER_HEIGHT, clientY - offsetRef.current.y))
			onChange({ ...nota, x, y })
		}
		function soltar() { setArrastando(false) }
		window.addEventListener('mousemove', mover)
		window.addEventListener('mouseup', soltar)
		window.addEventListener('touchmove', mover, { passive: true })
		window.addEventListener('touchend', soltar)
		return () => {
			window.removeEventListener('mousemove', mover)
			window.removeEventListener('mouseup', soltar)
			window.removeEventListener('touchmove', mover)
			window.removeEventListener('touchend', soltar)
		}
	}, [arrastando])

	const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
	const inicio = ferias?.inicio ? new Date(ferias.inicio) : null
	const fim = ferias?.fim ? new Date(ferias.fim) : null
	fim?.setHours(23, 59, 59, 999)

	const emFerias = inicio && fim && hoje >= inicio && new Date() <= fim
	const aposFerias = fim && new Date() > fim

	// some automaticamente após o fim das férias
	useEffect(() => {
		if (aposFerias) onRemover()
	}, [aposFerias])

	const countdown = !emFerias && inicio ? calcularCountdown(ferias.inicio) : null

	return (
		<div
			ref={ref}
			onMouseEnter={() => setHover(true)}
			onMouseLeave={() => setHover(false)}
			className="bg-[#161827]"
			style={{
				position: 'fixed', left: nota.x, top: nota.y,
				zIndex: bloqueado ? 10 : 1000,
				width: '295px',
				userSelect: 'none',
				boxShadow: arrastando ? '0 12px 32px rgba(0,0,0,0.35)' : '0 4px 18px rgba(0,0,0,0.25)',
				transition: arrastando ? 'none' : 'box-shadow 0.2s',
				border: '1px solid var(--accent)',
				borderRadius: 16,
			}}
		>
			{/* barra de drag */}
			<div
				className="px-2 pt-2 pb-3 rounded-t-xl"
				onMouseDown={iniciarArrasto}
				onTouchStart={iniciarArrasto}
				style={{
					display: 'flex', alignItems: 'center', justifyContent: 'space-between',
					height: 20, display: 'flex',
					background: 'var(--accent)',
					cursor: arrastando ? 'grabbing' : 'grab',
					opacity: hover || arrastando ? 1 : 0,
					transition: 'opacity 0.15s',
					pointerEvents: hover || arrastando ? 'auto' : 'none',
				}}
			>
				<span className='text-white/0'>X</span>
				<MoreHorizIcon style={{ fontSize: '1rem', color: '#FFF', pointerEvents: 'none' }} />
				<button
					onMouseDown={e => e.stopPropagation()}
					onClick={e => { e.stopPropagation(); onRemover() }}
					style={{
						background: 'none', border: 'none', cursor: 'pointer',
						color: 'rgba(255,255,255)', padding: 2,
						opacity: hover ? 1 : 0, transition: 'opacity 0.15s',
					}}
				>
					<CloseIcon style={{ fontSize: '0.9rem' }} />
				</button>
			</div>

			{/* botão fechar */}


			<div className="mx-2 mb-1" style={{ padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
				<div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent)' }}>
					<span className="pb-1" style={{ fontSize: '0.90rem', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--accent)', textAlign: 'center', lineHeight: 1.4 }}>
						{emFerias ? 'Você está de férias!' : 'Contagem regressiva para as férias!'}
					</span>
				</div>

				{emFerias ? (
					<span style={{ fontSize: '2.5rem' }}>🏖️</span>
				) : countdown ? (
					<div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
						{[['dias', countdown.dias], ['h', countdown.horas], ['min', countdown.minutos], ['s', countdown.segundos]].map(([label, val]) => (
							<div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 36 }}>
								<span className="bg-white/7 p-3 rounded-2xl" style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '5px', letterSpacing: '0.05em', color: '#fff', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
									{String(val).padStart(2, '0')}
								</span>
								<span className="text-white/80" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.15em' }}>{label}</span>
							</div>
						))}
					</div>
				) : null}

				{ferias?.inicio && ferias?.fim && (
					<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
						<span className="text-white/60" style={{ fontSize: '0.80rem', letterSpacing: '0.1em' }}>
							{formatarData(ferias.inicio)} → {formatarData(ferias.fim)}
						</span>
					</div>
				)}
			</div>
		</div>
	)
}
