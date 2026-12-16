
'use client'

import type { ReactNode } from 'react'

interface CardProps {
  titulo: string
  valor: number
  cor?: string
  descricao?: string
  icone?: ReactNode
  formato?: 'moeda' | 'numero'
}

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const formatadorNumero = new Intl.NumberFormat('pt-BR')

const titulosFinanceiros = [
  'custo total',
  'manutenção',
  'combustível',
  'custo por veículo',
  'custo',
]

export default function Card({
  titulo,
  valor,
  cor = 'text-white',
  descricao,
  icone,
  formato,
}: CardProps) {

  const ehFinanceiro =
    formato === 'moeda' ||
    (
      formato !== 'numero' &&
      titulosFinanceiros.includes(titulo.toLowerCase().trim())
    )

  const formatarValor = () => {
    if (!Number.isFinite(valor)) {
      return '—'
    }

    return ehFinanceiro
      ? formatadorMoeda.format(valor)
      : formatadorNumero.format(valor)
  }

  return (
    <div
      className="
        group relative
        overflow-hidden
        rounded-2xl
        border border-[#263449]
        bg-[#111827]
        p-5 sm:p-6
        shadow-lg shadow-black/10
        transition-all duration-300
        hover:border-[#10b981]/40
        hover:bg-[#172235]
        hover:shadow-xl hover:shadow-black/20
      "
    >
      {/* DETALHE DECORATIVO */}
      <div
        className="
          pointer-events-none
          absolute right-0 top-0
          h-24 w-24
          rounded-full
          bg-[#10b981]/5
          blur-2xl
          transition-all duration-300
          group-hover:bg-[#10b981]/10
        "
      />

      {/* CABEÇALHO */}
      <div className="relative flex items-center justify-between gap-3">

        <p className="
          text-xs font-semibold
          uppercase tracking-[0.12em]
          text-slate-400
        ">
          {titulo}
        </p>

        {icone && (
          <div className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl
            border border-[#10b981]/15
            bg-[#10b981]/10
            text-[#10b981]
            transition-all duration-300
            group-hover:border-[#10b981]/30
            group-hover:bg-[#10b981]/15
          ">
            {icone}
          </div>
        )}

      </div>

      {/* VALOR */}
      <div className="relative mt-5">

        <h2 className={`
          break-words
          text-3xl font-bold
          tracking-tight
          sm:text-4xl
          ${cor}
        `}>
          {formatarValor()}
        </h2>

      </div>

      {/* DESCRIÇÃO */}
      {descricao && (
        <p className="
          relative mt-3
          text-sm leading-relaxed
          text-slate-500
        ">
          {descricao}
        </p>
      )}

      {/* INDICADOR INFERIOR */}
      <div className="
        absolute bottom-0 left-0
        h-[2px] w-0
        bg-[#10b981]
        transition-all duration-300
        group-hover:w-full
      " />

    </div>
  )
}
