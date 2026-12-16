
'use client'

import { useAuth } from '@/app/contexts/AuthContext'
import {
  Wallet,
  Wrench,
  Fuel,
  Calculator,
  CarFront,
  Users,
  Route,
  ClipboardList,
  Gauge,
  TrendingUp,
  ShieldCheck,
  Info,
  ArrowUpRight,
} from 'lucide-react'

interface DashboardProps {
  totalVeiculos: number
  totalMotoristas: number
  totalViagens: number
  totalManutencoes: number
  totalAbastecimentos: number
  custoTotalManutencao: number
  custoTotalCombustivel: number
}

export default function Dashboard({
  totalVeiculos,
  totalMotoristas,
  totalViagens,
  totalManutencoes,
  totalAbastecimentos,
  custoTotalManutencao = 0,
  custoTotalCombustivel = 0,
}: DashboardProps) {
  const { isAdmin, loading } = useAuth()

  const veiculos = Number(totalVeiculos || 0)
  const motoristas = Number(totalMotoristas || 0)
  const viagens = Number(totalViagens || 0)
  const manutencoes = Number(totalManutencoes || 0)
  const abastecimentos = Number(totalAbastecimentos || 0)

  const custoManutencao = Number(custoTotalManutencao || 0)
  const custoCombustivel = Number(custoTotalCombustivel || 0)

  const custoTotal = custoManutencao + custoCombustivel

  const mediaCustoPorVeiculo = veiculos > 0
    ? custoTotal / veiculos
    : 0

  const formatarMoeda = (valor: number) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor)

  const indicadoresFinanceiros = [
    {
      titulo: 'Custo Total',
      valor: formatarMoeda(custoTotal),
      descricao: 'Manutenção + combustível',
      icon: Wallet,
      destaque: 'text-rose-400',
      fundo: 'bg-rose-500/10',
      borda: 'border-rose-500/20',
      detalhe: 'Despesas acumuladas',
    },
    {
      titulo: 'Manutenção',
      valor: formatarMoeda(custoManutencao),
      descricao: 'Gastos registrados em oficina',
      icon: Wrench,
      destaque: 'text-amber-400',
      fundo: 'bg-amber-500/10',
      borda: 'border-amber-500/20',
      detalhe: 'Custos técnicos',
    },
    {
      titulo: 'Combustível',
      valor: formatarMoeda(custoCombustivel),
      descricao: 'Abastecimentos registrados',
      icon: Fuel,
      destaque: 'text-emerald-400',
      fundo: 'bg-emerald-500/10',
      borda: 'border-emerald-500/20',
      detalhe: 'Consumo da frota',
    },
    {
      titulo: 'Custo por Veículo',
      valor: formatarMoeda(mediaCustoPorVeiculo),
      descricao: 'Média por veículo cadastrado',
      icon: Calculator,
      destaque: 'text-sky-400',
      fundo: 'bg-sky-500/10',
      borda: 'border-sky-500/20',
      detalhe: 'Média operacional',
    },
  ]

  const indicadoresOperacionais = [
    {
      titulo: 'Veículos',
      valor: veiculos,
      descricao: 'Veículos cadastrados',
      icon: CarFront,
      destaque: 'text-emerald-400',
    },
    {
      titulo: 'Motoristas',
      valor: motoristas,
      descricao: 'Motoristas cadastrados',
      icon: Users,
      destaque: 'text-sky-400',
    },
    {
      titulo: 'Viagens',
      valor: viagens,
      descricao: 'Operações registradas',
      icon: Route,
      destaque: 'text-violet-400',
    },
    {
      titulo: 'Manutenções',
      valor: manutencoes,
      descricao: 'Histórico técnico',
      icon: ClipboardList,
      destaque: 'text-amber-400',
    },
    {
      titulo: 'Abastecimentos',
      valor: abastecimentos,
      descricao: 'Registros de abastecimento',
      icon: Gauge,
      destaque: 'text-cyan-400',
    },
  ]

  const statusAcesso = loading
    ? {
        texto: 'Verificando perfil de acesso...',
        cor: 'text-amber-400',
        fundo: 'bg-amber-400',
      }
    : isAdmin
      ? {
          texto: 'Administrador autenticado · Gerenciamento',
          cor: 'text-emerald-400',
          fundo: 'bg-emerald-400',
        }
      : {
          texto: 'Acesso público · Somente leitura',
          cor: 'text-sky-400',
          fundo: 'bg-sky-400',
        }

  return (
    <div className="space-y-8">

      {/* CABEÇALHO EXECUTIVO */}
      <section>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-400">
                Painel de controle
              </span>
            </div>

            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Visão Executiva
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Indicadores financeiros e operacionais da frota.
            </p>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-800 bg-[#111827] px-3 py-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-medium text-slate-300">
              Resumo operacional
            </span>
          </div>
        </div>
      </section>

      {/* INDICADORES FINANCEIROS */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              Indicadores financeiros
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Resumo dos custos registrados
            </p>
          </div>

          <Wallet className="h-5 w-5 text-slate-500" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {indicadoresFinanceiros.map((item) => {
            const Icon = item.icon

            return (
              <article
                key={item.titulo}
                className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-[#111827] p-5 transition duration-300 hover:-translate-y-1 hover:border-slate-700 hover:bg-[#151f30]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      {item.titulo}
                    </p>

                    <p className="mt-3 break-words text-2xl font-black tracking-tight text-white sm:text-[26px]">
                      {item.valor}
                    </p>
                  </div>

                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${item.fundo} ${item.borda}`}>
                    <Icon className={`h-5 w-5 ${item.destaque}`} />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-800 pt-4">
                  <span className="text-xs text-slate-500">
                    {item.descricao}
                  </span>

                  <ArrowUpRight className={`h-4 w-4 shrink-0 ${item.destaque} opacity-70 transition group-hover:opacity-100`} />
                </div>

                <div className={`absolute -bottom-10 -right-8 h-24 w-24 rounded-full opacity-[0.035] blur-2xl ${item.fundo}`} />
              </article>
            )
          })}
        </div>
      </section>

      {/* INDICADORES OPERACIONAIS */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              Indicadores operacionais
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Visão geral dos registros do sistema
            </p>
          </div>

          <Gauge className="h-5 w-5 text-slate-500" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {indicadoresOperacionais.map((item) => {
            const Icon = item.icon

            return (
              <article
                key={item.titulo}
                className="rounded-2xl border border-slate-800 bg-[#111827] p-5 transition duration-300 hover:border-slate-700 hover:bg-[#151f30]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-800/70">
                    <Icon className={`h-5 w-5 ${item.destaque}`} />
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Total
                  </span>
                </div>

                <p className="mt-5 text-3xl font-black tracking-tight text-white">
                  {item.valor.toLocaleString('pt-BR')}
                </p>

                <h4 className="mt-1 text-sm font-semibold text-slate-300">
                  {item.titulo}
                </h4>

                <p className="mt-1 text-xs text-slate-500">
                  {item.descricao}
                </p>
              </article>
            )
          })}
        </div>
      </section>

      {/* AMBIENTE DEMONSTRATIVO */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#172235] to-[#111827] p-5 sm:p-7">

        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-500/[0.06] blur-3xl" />

        <div className="relative">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
                <Info className="h-6 w-6 text-emerald-400" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">
                  Ambiente demonstrativo
                </h3>

                <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-emerald-400">
                  AW TECHNOLOGY · LOGIXFLOW
                </p>
              </div>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-xs font-semibold text-slate-300">
                Plataforma demonstrativa
              </span>
            </div>

          </div>

          <p className="mt-5 max-w-4xl text-sm leading-7 text-slate-400">
            Este sistema apresenta uma demonstração de gestão de frotas,
            com dados fictícios para consulta de indicadores, viagens,
            veículos, motoristas, manutenções e abastecimentos.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/70 pt-5">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${statusAcesso.fundo}`} />

              <span className={`text-xs font-semibold ${statusAcesso.cor}`}>
                {statusAcesso.texto}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Controle de acesso ativo</span>
            </div>
          </div>
        </div>
      </section>

    </div>
  )
}
