
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity } from 'lucide-react'

import { useAuth } from '@/app/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

import Navbar from '@/components/Navbar'
import Dashboard from '@/components/Dashboard'
import Frota from '@/components/Frota'
import Motoristas from '@/components/Motoristas'
import Viagens from '@/components/Viagens'
import Manutencoes from '@/components/Manutencoes'
import Abastecimentos from '@/components/Abastecimentos'

const PAGE_SIZE = 1000

export default function Home() {
  const { isAdmin, loading } = useAuth()

  const [aba, setAba] = useState('Dashboard')

  const [totalVeiculos, setTotalVeiculos] = useState(0)
  const [totalMotoristas, setTotalMotoristas] = useState(0)
  const [totalViagens, setTotalViagens] = useState(0)
  const [totalManutencoes, setTotalManutencoes] = useState(0)
  const [totalAbastecimentos, setTotalAbastecimentos] = useState(0)

  const [custoTotalManutencao, setCustoTotalManutencao] = useState(0)
  const [custoTotalCombustivel, setCustoTotalCombustivel] = useState(0)

  const isFetchingRef = useRef(false)
  const refreshPendingRef = useRef(false)
  const isMountedRef = useRef(false)

  const carregarDashboard = useCallback(async () => {
    if (!isMountedRef.current) return

    if (isFetchingRef.current) {
      refreshPendingRef.current = true
      return
    }

    isFetchingRef.current = true

    try {
      do {
        refreshPendingRef.current = false

        // Contagens exatas das tabelas principais
        const [
          resVeiculos,
          resMotoristas,
          resViagens,
        ] = await Promise.all([
          supabase
            .from('veiculos')
            .select('*', { count: 'exact', head: true }),

          supabase
            .from('motoristas')
            .select('*', { count: 'exact', head: true }),

          supabase
            .from('viagens')
            .select('*', { count: 'exact', head: true }),
        ])

        if (resVeiculos.error) throw resVeiculos.error
        if (resMotoristas.error) throw resMotoristas.error
        if (resViagens.error) throw resViagens.error

        // Busca paginada das manutenções
        const carregarManutencoes = async () => {
          let quantidade = 0
          let custoTotal = 0
          let inicio = 0

          while (true) {
            const { data, error } = await supabase
              .from('manutencoes')
              .select('id, custo')
              .order('id', { ascending: true })
              .range(inicio, inicio + PAGE_SIZE - 1)

            if (error) throw error

            const registros = data ?? []

            quantidade += registros.length

            for (const item of registros) {
              const valor = Number(item.custo)

              if (Number.isFinite(valor)) {
                custoTotal += valor
              }
            }

            if (registros.length < PAGE_SIZE) break

            inicio += PAGE_SIZE
          }

          return { quantidade, custoTotal }
        }

        // Busca paginada dos abastecimentos
        const carregarAbastecimentos = async () => {
          let quantidade = 0
          let custoTotal = 0
          let inicio = 0

          while (true) {
            const { data, error } = await supabase
              .from('abastecimentos')
              .select('id, total, litros, valor_litro')
              .order('id', { ascending: true })
              .range(inicio, inicio + PAGE_SIZE - 1)

            if (error) throw error

            const registros = data ?? []

            quantidade += registros.length

            for (const item of registros) {
              const valor = item.total !== null
                ? Number(item.total)
                : Number(item.litros) * Number(item.valor_litro)

              if (Number.isFinite(valor)) {
                custoTotal += valor
              }
            }

            if (registros.length < PAGE_SIZE) break

            inicio += PAGE_SIZE
          }

          return { quantidade, custoTotal }
        }

        const [manutencoes, abastecimentos] = await Promise.all([
          carregarManutencoes(),
          carregarAbastecimentos(),
        ])

        if (!isMountedRef.current) return

        // Atualização dos indicadores
        setTotalVeiculos(resVeiculos.count ?? 0)
        setTotalMotoristas(resMotoristas.count ?? 0)
        setTotalViagens(resViagens.count ?? 0)

        setTotalManutencoes(manutencoes.quantidade)
        setTotalAbastecimentos(abastecimentos.quantidade)

        setCustoTotalManutencao(manutencoes.custoTotal)
        setCustoTotalCombustivel(abastecimentos.custoTotal)

      } while (
        isMountedRef.current &&
        refreshPendingRef.current
      )

    } catch (error) {
      if (isMountedRef.current) {
        console.error('Erro ao carregar dashboard:', error)
      }
    } finally {
      isFetchingRef.current = false
    }
  }, [])

  // Inicialização e sincronização com Supabase
  useEffect(() => {
    isMountedRef.current = true

    // Adia a carga inicial para evitar atualização síncrona no efeito
    const initialLoad = window.setTimeout(() => {
      void carregarDashboard()
    }, 0)

    // Inscrição nos eventos em tempo real
    const channel = supabase
      .channel('dashboard_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'veiculos' },
        () => void carregarDashboard()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'motoristas' },
        () => void carregarDashboard()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'viagens' },
        () => void carregarDashboard()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'manutencoes' },
        () => void carregarDashboard()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'abastecimentos' },
        () => void carregarDashboard()
      )
      .subscribe()

    // Atualização periódica de segurança
    const interval = window.setInterval(() => {
      void carregarDashboard()
    }, 10000)

    return () => {
      isMountedRef.current = false

      window.clearTimeout(initialLoad)
      window.clearInterval(interval)

      void supabase.removeChannel(channel)
    }
  }, [carregarDashboard])

  return (
    <main className="min-h-screen bg-[#0b1120] text-slate-100 lg:pl-[270px]">

      <Navbar aba={aba} setAba={setAba} />

      <div className="min-h-screen">

        {/* Cabeçalho da página */}
        <header className="border-b border-slate-800/80 bg-[#0b1120]/90 px-4 py-5 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-3 sm:flex-row sm:items-center">

            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500">
                <span>LogixFlow</span>
                <span>/</span>
                <span className="text-emerald-400">{aba}</span>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-white">
                {aba}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                {aba === 'Dashboard'
                  ? 'Acompanhe os indicadores e o desempenho da sua frota.'
                  : `Gerencie e acompanhe as informações de ${aba.toLowerCase()}.`}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 sm:self-auto">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-xs font-semibold text-emerald-400">
                Operação online
              </span>
            </div>

          </div>
        </header>

        {/* Conteúdo dos módulos */}
        <section className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

          {aba === 'Dashboard' && (
            <>
              <Dashboard
                totalVeiculos={totalVeiculos}
                totalMotoristas={totalMotoristas}
                totalViagens={totalViagens}
                totalManutencoes={totalManutencoes}
                totalAbastecimentos={totalAbastecimentos}
                custoTotalManutencao={custoTotalManutencao}
                custoTotalCombustivel={custoTotalCombustivel}
              />

              {/* Apresentação do sistema */}
              <div className="mt-8 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#172235] to-[#111827] p-6 shadow-xl sm:p-8">

                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">
                    <Activity className="h-7 w-7 text-emerald-400" />
                  </div>

                  <div>
                    <h3 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                      Bem-vindo ao LOGIX
                      <span className="text-emerald-400">FLOW</span>
                    </h3>

                    <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
                      Sistema demonstrativo para gerenciamento de frotas,
                      motoristas, viagens, abastecimentos e manutenções,
                      integrado ao Supabase com sincronização em tempo real.
                      Os dados apresentados são fictícios.{' '}
                      {loading
                        ? 'Verificando perfil de acesso...'
                        : isAdmin
                          ? 'Administrador autenticado: acesso às operações de gerenciamento.'
                          : 'Visitante: acesso somente para consulta.'}
                    </p>
                  </div>

                </div>

                <div className="mt-6 border-t border-slate-700/70 pt-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                    AW TECHNOLOGY · Gestão inteligente de frotas
                  </p>
                </div>

              </div>
            </>
          )}

          {aba === 'Frota' && <Frota />}
          {aba === 'Motoristas' && <Motoristas />}
          {aba === 'Viagens' && <Viagens />}
          {aba === 'Manutenções' && <Manutencoes />}
          {aba === 'Abastecimentos' && <Abastecimentos />}

        </section>
      </div>
    </main>
  )
}
