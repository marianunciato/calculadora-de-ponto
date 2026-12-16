import { useState, useRef } from 'react'
import SettingsIcon from '@mui/icons-material/Settings'
import CloseIcon from '@mui/icons-material/Close'
import WallpaperIcon from '@mui/icons-material/Wallpaper'
import { iniciarLoginSpotify, desconectarSpotify, spotifyConectado } from '../utils/spotify'

function WallpaperRow({ wallpaper, onChange }) {
	const inputRef = useRef()
	function handleFile(e) {
		const file = e.target.files[0]
		if (!file) return
		const reader = new FileReader()
		reader.onload = ev => onChange(ev.target.result)
		reader.readAsDataURL(file)
	}
	return (
		<div className="bg-[#1e2030] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
			<div>
				<p className="text-sm font-medium">Papel de parede</p>
				<p className="text-xs text-white/40">Imagem de fundo personalizada</p>
			</div>
			<div className="flex items-center gap-2">
				{wallpaper && (
					<button onClick={() => onChange(null)} className="text-xs text-white/40 hover:text-red-400 transition-colors">Remover</button>
				)}
				<button onClick={() => inputRef.current.click()} className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold accent-bg accent-bg-hover text-white transition-colors cursor-pointer">
					<WallpaperIcon fontSize="inherit" />
					{wallpaper ? 'Trocar' : 'Escolher'}
				</button>
				<input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
			</div>
		</div>
	)
}

const JORNADAS = ['04:00', '06:00', '08:00', '08:48', '12:00']

const CORES = [
	{ id: 'roxo',     bg: '#9333ea' },
	{ id: 'azul',     bg: '#2563eb' },
	{ id: 'verde',    bg: '#16a34a' },
	{ id: 'amarelo',  bg: '#d97706' },
	{ id: 'vermelho', bg: '#dc2626' },
	{ id: 'rosa',     bg: '#db2777' },
	{ id: 'contrast', bg: 'conic-gradient(#ffffff 180deg, #000000 180deg)' },
]

function Toggle({ checked, onChange }) {
	return (
		<button
			onClick={() => onChange(!checked)}
			className={`relative w-11 h-6 rounded-full transition-colors duration-300 ${checked ? 'accent-bg' : 'bg-white/10'}`}
		>
			<span className={`absolute top-1 w-4 h-4 rounded-full transition-all duration-300 ${checked ? 'left-6' : 'left-1'}`} style={{ backgroundColor: checked ? 'var(--accent-text-color, #ffffff)' : '#ffffff' }} />
		</button>
	)
}

function Row({ label, desc, children }) {
	return (
		<div className="bg-[#1e2030] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
			<div>
				<p className="text-sm font-medium">{label}</p>
				<p className="text-xs text-white/40">{desc}</p>
			</div>
			{children}
		</div>
	)
}

export default function PreferenciasModal({ prefs, onSalvar, onFechar }) {
	const [local, setLocal] = useState(prefs)
	const [conectado, setConectado] = useState(spotifyConectado)
	const set = (key, val) => setLocal(p => ({ ...p, [key]: val }))

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" onClick={onFechar}>
			<div className="bg-[#161827] rounded-2xl w-full max-w-lg flex flex-col p-6 max-h-[90vh]" onClick={e => e.stopPropagation()}>

				{/* Header */}
				<div className="flex items-center justify-between shrink-0 pb-5">
					<div className="flex items-center gap-2 accent-text font-bold text-lg">
						<SettingsIcon fontSize="small" />
						<span className="text-white">Preferências</span>
					</div>
					<button onClick={onFechar} className="text-white/40 hover:text-white transition-colors">
						<CloseIcon fontSize="small" />
					</button>
				</div>

				<div className="flex flex-col gap-5 overflow-y-auto flex-1 pr-1 py-5">
					{/* Geral */}
					<div className="flex flex-col gap-2">
						<p className="text-xs font-bold tracking-[0.25em] text-white/40 uppercase">Geral</p>
						<Row label="Salvar dados no navegador" desc="Lembra sua jornada diária (localStorage)">
							<Toggle checked={local.salvarDados} onChange={v => set('salvarDados', v)} />
						</Row>
					</div>

					{/* Cor de acento */}
					<div className="flex flex-col gap-4">
						<p className="text-xs font-bold tracking-[0.25em] text-white/40 uppercase">Tema</p>				
						<Row label="Tema claro" desc="Alterna entre fundo escuro e claro">
							<Toggle checked={local.tema === 'claro'} onChange={v => set('tema', v ? 'claro' : 'escuro')} />
						</Row>
						<WallpaperRow wallpaper={local.wallpaper} onChange={v => set('wallpaper', v)} />
						<div className="flex gap-4 flex-wrap justify-center">
							{CORES.map(({ id, bg }) => (
								<button
									key={id}
									onClick={() => set('cor', id)}
									title={id.charAt(0).toUpperCase() + id.slice(1)}
									style={{ background: bg }}
									className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${
										local.cor === id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#535353] scale-110' : ''
									}`}
								/>
							))}
						</div>	
					</div>

					{/* Cálculo de Ponto */}
					<div className="flex flex-col gap-2">
						<p className="text-xs font-bold tracking-[0.25em] text-white/40 uppercase">Cálculo de Ponto</p>
						<Row label="Jornada Padrão" desc="Meta diária de horas a cumprir">
							<select
								value={local.jornadaPadrao}
								onChange={e => set('jornadaPadrao', e.target.value)}
								className="bg-[#0d0f1a] border border-white/10 text-white text-sm rounded-lg px-3 py-2 outline-none"
							>
								{JORNADAS.map(j => <option key={j} value={j}>{j} hrs</option>)}
							</select>
						</Row>
						<Row label="Tolerância de Ponto" desc="Margem de erro para marcações">
							<div className="flex items-center gap-2">
								<input
									type="number"
									min={0}
									max={60}
									value={local.tolerancia}
									onChange={e => set('tolerancia', Number(e.target.value))}
									className="bg-[#0d0f1a] border border-white/10 text-white text-sm rounded-lg w-16 px-3 py-2 outline-none text-center"
								/>
								<span className="text-xs text-white/40">min</span>
							</div>
						</Row>
					</div>

					{/* Férias */}
					<div className="flex flex-col gap-2">
						<p className="text-xs font-bold tracking-[0.25em] text-white/40 uppercase">Férias</p>
						<Row label="Modo férias" desc="Exclui o período do banco de horas">
							<Toggle checked={local.ferias?.ativo ?? false} onChange={v => set('ferias', { ...local.ferias, ativo: v })} />
						</Row>
						{local.ferias?.ativo && (
							<div className="bg-[#1e2030] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
								<p className="text-sm font-medium">Período</p>
								<div className="flex items-center gap-2">
									<input
										type="date"
										value={local.ferias?.inicio ?? ''}
										onChange={e => set('ferias', { ...local.ferias, inicio: e.target.value })}
										className="bg-[#0d0f1a] border border-white/10 text-white text-xs rounded-lg px-2 py-1.5 outline-none"
									/>
									<span className="text-white/30 text-xs">até</span>
									<input
										type="date"
										value={local.ferias?.fim ?? ''}
										onChange={e => set('ferias', { ...local.ferias, fim: e.target.value })}
										className="bg-[#0d0f1a] border border-white/10 text-white text-xs rounded-lg px-2 py-1.5 outline-none"
									/>
								</div>
							</div>
						)}
					</div>

					{/* Alertas */}
					<div className="flex flex-col gap-2">
						<p className="text-xs font-bold tracking-[0.25em] text-white/40 uppercase">Alertas</p>
						<Row label="Notificar fim do expediente" desc="Envia um alerta sonoro quando zerar">
							<Toggle checked={local.notificarFim} onChange={v => set('notificarFim', v)} />
						</Row>
					</div>

					{/* Integrações */}
					<div className="flex flex-col gap-2">
						<p className="text-xs font-bold tracking-[0.25em] text-white/40 uppercase">Integrações</p>
						<Row label={<span className="flex items-center gap-2">Spotify <span className="text-xs font-bold px-1.5 py-0.5 rounded-full" style={{ background: '#1db95422', color: '#1db954', fontSize: '0.6rem', letterSpacing: '0.1em' }}>BETA</span></span>} desc={conectado ? 'Mostra a música tocando na tela' : 'Veja o que está tocando agora'}>
							{conectado ? (
								<button
									onClick={() => { desconectarSpotify(); setConectado(false) }}
									className="text-xs text-white/40 hover:text-red-400 transition-colors cursor-pointer"
								>
									Desconectar
								</button>
							) : (
								<button
									onClick={iniciarLoginSpotify}
									className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer"
									style={{ background: '#1db954', color: '#000' }}
								>
									Conectar
								</button>
							)}
						</Row>
					</div>

					{/* Créditos */}
					<a
						href="https://docs.google.com/forms/d/e/1FAIpQLSd-DDb8h9HrKeCQzH5f-d5DGcq7RRd3quOa8BSMbFPABKMYZw/viewform?usp=publish-editor"
						target="_blank"
						rel="noreferrer"
						className="text-center text-xs text-white/40 hover:text-white/70 transition-colors"
					>
						Dúvidas, problemas ou sugestões? Clique aqui 💬
					</a>
					<a
						href="https://www.linkedin.com/in/marianunciato/"
						target="_blank"
						rel="noreferrer"
						className="text-center text-xs text-white/40 hover:text-white/70 transition-colors"
					>
						Feito com 💜 por Maria Eduarda Anunciato
					</a>
				</div>

				{/* Ações */}
				<div className="flex gap-3 shrink-0 pt-5">
					<button
						onClick={onFechar}
						className="flex-1 py-3 rounded-xl border border-white/10 hover:border-white/30 text-sm font-bold tracking-widest uppercase transition-colors"
					>
						Cancelar
					</button>
					<button
						onClick={() => onSalvar(local)}
						className="flex-1 py-3 rounded-xl accent-bg accent-bg-hover text-white text-sm font-bold tracking-widest uppercase transition-colors"
					>
						Salvar Alterações
					</button>
				</div>

			</div>
		</div>
	)
}
