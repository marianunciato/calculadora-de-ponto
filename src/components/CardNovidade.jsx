import { useState } from 'react'
import CloseIcon from '@mui/icons-material/Close'
import CelebrationIcon from '@mui/icons-material/Celebration'

const TITULO = 'Chegaram os papéis de parede!'

const TITULO_NOVIDADE = 'Esse cantinho é só seu, use o papel de parede da sua preferência!'
const NOVIDADE = 'Vá até o menu de preferências, escolha a sua imagem favorita e combine o tema com a mesma.'
const DICA = 'Opte por imagens de tamanho grande para garantir uma melhor definição.'

const NOVIDADE_ID = 'novidade-paletas-v8'

export default function CardNovidade() {
	const [visivel, setVisivel] = useState(() => localStorage.getItem(NOVIDADE_ID) !== 'fechado')

	if (!visivel) return null

	function fechar() {
		localStorage.setItem(NOVIDADE_ID, 'fechado')
		setVisivel(false)
	}

	return (
		<div className="fixed bottom-6 right-6 z-40 w-72 bg-[#161827] rounded-2xl overflow-hidden shadow-xl" style={{ border: '2px solid var(--accent)' }}>
			<div className="flex justify-end p-1 m-2">
				<button onClick={fechar} className="text-white/20 hover:text-white/60 transition-colors flex">
					<CloseIcon style={{ fontSize: 16 }} />
				</button>				
			</div>
			<div className="flex justify-between items-center  px-4 pb-2 gap-2 text-white text-xs font-bold tracking-[0.2em] uppercase">
				<span>🎉 {TITULO} </span>
			</div>
			<div className="flex flex-col gap-2">
				<p className="text-sm font-medium text-white/80 leading-relaxed px-4">{TITULO_NOVIDADE}</p>
				<p className="text-sm text-white/70 leading-relaxed px-4">{NOVIDADE}</p>
				<p className="text-sm text-white/60 leading-relaxed px-4 pb-4"><strong>DICA:&nbsp;</strong>{DICA}</p>
			</div>
		</div>
	)
}
