
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Plus,
  Car,
  Milestone,
  Calendar,
  RefreshCw,
  AlertCircle,
  Trash2,
  Edit3,
  X,
  Fuel,
  Search,
  Truck,
  ShieldCheck,
  Activity,
  Tag,
} from 'lucide-react'

import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/contexts/AuthContext'

interface Veiculo {
  id: number
  placa: string
  modelo: string
  marca: string | null
  ano: number | null
  tipo: string | null
  status: string | null
  km_atual: number | null
}

interface VeiculoForm {
  placa: string
  modelo: string
  marca: string
  ano: number
  tipo: string
  status: string
  km_atual: number
}

const FORM_INICIAL: VeiculoForm = {
  placa: '',
  modelo: '',
  marca: '',
  ano: new Date().getFullYear(),
  tipo: '',
  status: 'DISPONIVEL',
  km_atual: 0,
}

export default function Frota() {
  const { isAdmin } = useAuth()

  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [totalVeiculos, setTotalVeiculos] = useState(0)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [atualizando, setAtualizando] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<VeiculoForm>(FORM_INICIAL)
  const [salvando, setSalvando] = useState(false)
  const [excluindoId, setExcluindoId] = useState<number | null>(null)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [busca, setBusca] = useState('')

  const isFetchingRef = useRef(false)
  const isMountedRef = useRef(false)

  const fetchData = useCallback(async () => {
    if (isFetchingRef.current) return

    isFetchingRef.current = true

    if (isMountedRef.current) {
      setAtualizando(true)
    }

    try {
      const { data, error, count } = await supabase
        .from('veiculos')
        .select('*', { count: 'exact' })
        .order('placa')

      if (error) throw error

      if (isMountedRef.current) {
        setVeiculos((data || []) as Veiculo[])
        setTotalVeiculos(count ?? 0)
        setErro(null)
      }
    } catch (error: unknown) {
      console.error('Erro ao buscar veículos:', error)

      if (isMountedRef.current) {
        setErro(
          'Não foi possível carregar os veículos. Verifique sua conexão e tente novamente.'
        )
      }
    } finally {
      isFetchingRef.current = false

      if (isMountedRef.current) {
        setLoading(false)
        setAtualizando(false)
      }
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true

    const timeoutId = window.setTimeout(() => {
      void fetchData()
    }, 0)

    const channel = supabase
      .channel('veiculos_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'veiculos',
        },
        () => {
          void fetchData()
        }
      )
      .subscribe()

    return () => {
      isMountedRef.current = false
      window.clearTimeout(timeoutId)
      void supabase.removeChannel(channel)
    }
  }, [fetchData])

  function getStatusStyle(status: string | null) {
    const normalized = status?.toLowerCase() || ''

    if (
      normalized === 'ativo' ||
      normalized === 'disponivel' ||
      normalized === 'disponível'
    ) {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    }

    if (
      normalized === 'manutencao' ||
      normalized === 'manutenção'
    ) {
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    }

    if (
      normalized === 'ocupado' ||
      normalized === 'em viagem'
    ) {
      return 'bg-sky-500/10 text-sky-400 border-sky-500/20'
    }

    return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
  }

  function formatarStatusTexto(status: string | null) {
    const normalized = status?.toLowerCase() || ''

    if (
      normalized === 'manutencao' ||
      normalized === 'manutenção'
    ) {
      return 'Em Manutenção'
    }

    if (
      normalized === 'ativo' ||
      normalized === 'disponivel' ||
      normalized === 'disponível'
    ) {
      return 'Disponível'
    }

    if (
      normalized === 'ocupado' ||
      normalized === 'em viagem'
    ) {
      return 'Em Viagem'
    }

    if (normalized === 'inativo') return 'Inativo'

    return status || 'Não informado'
  }

  const veiculosFiltrados = veiculos.filter((veiculo) => {
    const termo = busca.trim().toLowerCase()

    if (!termo) return true

    return [
      veiculo.placa,
      veiculo.modelo,
      veiculo.marca,
      veiculo.tipo,
      veiculo.status,
      String(veiculo.ano ?? ''),
    ].some((campo) => campo?.toLowerCase().includes(termo))
  })

  const disponiveis = veiculos.filter((veiculo) => {
    const status = veiculo.status?.toLowerCase() || ''

    return [
      'ativo',
      'disponivel',
      'disponível',
    ].includes(status)
  }).length

  const emManutencao = veiculos.filter((veiculo) => {
    const status = veiculo.status?.toLowerCase() || ''

    return [
      'manutencao',
      'manutenção',
    ].includes(status)
  }).length

  const emViagem = veiculos.filter((veiculo) => {
    const status = veiculo.status?.toLowerCase() || ''

    return [
      'ocupado',
      'em viagem',
    ].includes(status)
  }).length

  function abrirCadastro() {
    if (!isAdmin) return

    setEditId(null)
    setForm({ ...FORM_INICIAL })
    setErroAcao(null)
    setModalOpen(true)
  }

  function abrirEdicao(veiculo: Veiculo) {
    if (!isAdmin) return

    setEditId(veiculo.id)

    setForm({
      placa: veiculo.placa || '',
      modelo: veiculo.modelo || '',
      marca: veiculo.marca || '',
      ano: veiculo.ano || new Date().getFullYear(),
      tipo: veiculo.tipo || '',
      status: veiculo.status || 'DISPONIVEL',
      km_atual: Number(veiculo.km_atual || 0),
    })

    setErroAcao(null)
    setModalOpen(true)
  }

  function fecharModal() {
    if (salvando) return

    setModalOpen(false)
    setEditId(null)
    setForm({ ...FORM_INICIAL })
    setErroAcao(null)
  }

  async function salvarVeiculo() {
    if (!isAdmin || salvando) return

    if (!form.placa.trim() || !form.modelo.trim()) {
      setErroAcao('Preencha a placa e o modelo do veículo.')
      return
    }

    if (
      form.ano < 1900 ||
      form.ano > new Date().getFullYear() + 1
    ) {
      setErroAcao('Informe um ano de fabricação válido.')
      return
    }

    if (form.km_atual < 0) {
      setErroAcao('A quilometragem não pode ser negativa.')
      return
    }

    setSalvando(true)
    setErroAcao(null)

    try {
      const dados = {
        placa: form.placa.trim().toUpperCase(),
        modelo: form.modelo.trim(),
        marca: form.marca.trim() || null,
        ano: form.ano,
        tipo: form.tipo.trim() || null,
        status: form.status,
        km_atual: form.km_atual,
      }

      const response = editId
        ? await supabase
            .from('veiculos')
            .update(dados)
            .eq('id', editId)
        : await supabase
            .from('veiculos')
            .insert([dados])

      if (response.error) throw response.error

      setModalOpen(false)
      setEditId(null)
      setForm({ ...FORM_INICIAL })

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao salvar veículo:', error)

      setErroAcao(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o veículo.'
      )
    } finally {
      setSalvando(false)
    }
  }

  async function excluirVeiculo(id: number) {
    if (!isAdmin || excluindoId !== null) return

    const confirmar = window.confirm(
      'Deseja realmente remover este veículo da frota?'
    )

    if (!confirmar) return

    setExcluindoId(id)
    setErroAcao(null)

    try {
      const { error } = await supabase
        .from('veiculos')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao excluir veículo:', error)

      window.alert(
        error instanceof Error
          ? `Não foi possível excluir o veículo: ${error.message}`
          : 'Não foi possível excluir o veículo.'
      )
    } finally {
      setExcluindoId(null)
    }
  }

  const camposInput =
    'w-full rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10'

  const camposLabel =
    'mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-400'

  return (
    <div className="mx-auto max-w-[1600px] space-y-7 text-slate-100">

      {/* CABEÇALHO */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-400">
              Gestão operacional
            </span>
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Frota de Veículos
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Visualização e gerenciamento dos veículos da operação.
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={abrirCadastro}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06251c] shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]"
          >
            <Plus size={19} />
            Novo Veículo
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs font-semibold text-emerald-400">
            <ShieldCheck size={16} />
            Modo demonstração · Somente leitura
          </div>
        )}
      </section>

      {/* INDICADORES DA FROTA */}
      {!loading && !erro && (
        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Total de veículos
              </span>

              <Car className="h-5 w-5 text-emerald-400" />
            </div>

            <p className="mt-4 text-3xl font-black text-white">
              {totalVeiculos}
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Registros cadastrados
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Disponíveis
              </span>

              <Activity className="h-5 w-5 text-emerald-400" />
            </div>

            <p className="mt-4 text-3xl font-black text-emerald-400">
              {disponiveis}
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Prontos para operação
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Em viagem
              </span>

              <Truck className="h-5 w-5 text-sky-400" />
            </div>

            <p className="mt-4 text-3xl font-black text-sky-400">
              {emViagem}
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Veículos em operação
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Em manutenção
              </span>

              <WrenchIcon />
            </div>

            <p className="mt-4 text-3xl font-black text-amber-400">
              {emManutencao}
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Indisponíveis temporariamente
            </p>
          </div>

        </section>
      )}

      {/* CARREGAMENTO */}
      {loading && (
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-12 text-center">
          <RefreshCw className="mx-auto h-7 w-7 animate-spin text-emerald-400" />

          <p className="mt-4 text-sm font-medium text-slate-400">
            Buscando veículos na base de dados...
          </p>
        </div>
      )}

      {/* ERRO DE CONSULTA */}
      {!loading && erro && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
          <AlertCircle size={32} className="mx-auto mb-3 text-red-400" />

          <p className="font-semibold text-red-300">
            Erro ao carregar a frota
          </p>

          <p className="mt-2 text-sm text-slate-400">
            {erro}
          </p>

          <button
            type="button"
            onClick={() => void fetchData()}
            disabled={atualizando}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={atualizando ? 'animate-spin' : ''}
            />
            Tentar novamente
          </button>
        </div>
      )}

      {/* LISTAGEM */}
      {!loading && !erro && (
        <section className="space-y-5">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div>
              <h3 className="text-base font-bold text-white">
                Veículos cadastrados
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {totalVeiculos}{' '}
                {totalVeiculos === 1
                  ? 'veículo registrado'
                  : 'veículos registrados'}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                <input
                  type="search"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar veículo..."
                  className="w-full rounded-xl border border-slate-800 bg-[#111827] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 sm:w-64"
                />
              </div>

              <button
                type="button"
                onClick={() => void fetchData()}
                disabled={atualizando}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#111827] px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={atualizando ? 'animate-spin' : ''}
                />
                Atualizar
              </button>
            </div>

          </div>

          {erroAcao && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
              {erroAcao}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

            {veiculosFiltrados.map((veiculo) => (
              <article
                key={veiculo.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800 bg-[#111827] transition duration-300 hover:-translate-y-1 hover:border-slate-700 hover:bg-[#151f30]"
              >
                <div className="p-5 sm:p-6">

                  {/* IDENTIFICAÇÃO */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">

                      <div className="flex items-center gap-2">
                        <span className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                          {veiculo.marca || 'Sem Marca'}
                        </span>
                      </div>

                      <h3 className="mt-2 truncate text-2xl font-black tracking-tight text-white transition group-hover:text-emerald-400">
                        {veiculo.placa}
                      </h3>

                      <p className="mt-1 truncate text-sm font-medium text-slate-400">
                        {veiculo.modelo}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide ${getStatusStyle(veiculo.status)}`}
                    >
                      {formatarStatusTexto(veiculo.status)}
                    </span>
                  </div>

                  <div className="my-5 border-t border-slate-800" />

                  {/* DADOS TÉCNICOS */}
                  <div className="grid grid-cols-2 gap-3">

                    <div className="rounded-xl border border-slate-800 bg-[#0b1120]/70 p-3">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Milestone size={15} className="text-emerald-400" />

                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Quilometragem
                        </span>
                      </div>

                      <p className="mt-2 break-words font-mono text-sm font-bold text-white">
                        {Number(veiculo.km_atual || 0).toLocaleString('pt-BR')} KM
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0b1120]/70 p-3">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Calendar size={15} className="text-sky-400" />

                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Ano fabricação
                        </span>
                      </div>

                      <p className="mt-2 font-mono text-sm font-bold text-white">
                        {veiculo.ano || 'Não informado'}
                      </p>
                    </div>

                  </div>

                  {veiculo.tipo && (
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                      <Tag size={14} className="shrink-0 text-slate-600" />

                      <span>Categoria:</span>

                      <span className="truncate font-semibold text-slate-300">
                        {veiculo.tipo}
                      </span>
                    </div>
                  )}

                </div>

                {/* AÇÕES */}
                <div className="border-t border-slate-800 px-5 py-4 sm:px-6">

                  {isAdmin ? (
                    <div className="flex gap-2">

                      <button
                        type="button"
                        onClick={() => abrirEdicao(veiculo)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-400"
                      >
                        <Edit3 size={14} />
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => void excluirVeiculo(veiculo.id)}
                        disabled={excluindoId !== null}
                        className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2.5 text-xs font-bold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                      >
                        {excluindoId === veiculo.id ? (
                          <RefreshCw size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}

                        Excluir
                      </button>

                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                      <ShieldCheck size={14} />
                      Registro disponível apenas para consulta
                    </div>
                  )}

                </div>
              </article>
            ))}

            {veiculosFiltrados.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-700 bg-[#111827]/50 p-12 text-center">
                <Car className="mx-auto h-9 w-9 text-slate-600" />

                <p className="mt-4 font-semibold text-slate-300">
                  {busca
                    ? 'Nenhum veículo encontrado'
                    : 'Nenhum veículo cadastrado'}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  {busca
                    ? 'Tente pesquisar usando outra placa, marca ou modelo.'
                    : 'Os veículos cadastrados serão exibidos nesta área.'}
                </p>
              </div>
            )}

          </div>
        </section>
      )}

      {/* MODAL DE CADASTRO / EDIÇÃO */}
      {modalOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) fecharModal()
          }}
        >
          <div className="relative my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-[#111827] p-5 shadow-2xl sm:p-7">

            <button
              type="button"
              onClick={fecharModal}
              disabled={salvando}
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
              aria-label="Fechar formulário"
            >
              <X size={19} />
            </button>

            <div className="mb-7 pr-10">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
                <Car className="h-5 w-5 text-emerald-400" />
              </div>

              <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                {editId ? 'Editar Veículo' : 'Novo Veículo'}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Preencha as especificações técnicas do veículo.
              </p>
            </div>

            {erroAcao && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {erroAcao}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div>
                <label className={camposLabel}>
                  Placa *
                </label>

                <input
                  className={`${camposInput} font-semibold uppercase`}
                  placeholder="ABC-1234"
                  value={form.placa}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      placa: e.target.value.toUpperCase(),
                    })
                  }
                  maxLength={10}
                />
              </div>

              <div>
                <label className={camposLabel}>
                  Status operacional
                </label>

                <select
                  className={camposInput}
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="DISPONIVEL">Disponível</option>
                  <option value="MANUTENCAO">Em Manutenção</option>
                  <option value="OCUPADO">Em Viagem</option>
                  <option value="INATIVO">Inativo</option>
                </select>
              </div>

              <div>
                <label className={camposLabel}>
                  Marca
                </label>

                <input
                  className={camposInput}
                  placeholder="Ex: Volvo, Scania, Fiat..."
                  value={form.marca}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      marca: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className={camposLabel}>
                  Modelo *
                </label>

                <input
                  className={camposInput}
                  placeholder="Ex: FH 540 / Uno 1.0"
                  value={form.modelo}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      modelo: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className={camposLabel}>
                  Tipo / Categoria
                </label>

                <input
                  className={camposInput}
                  placeholder="Ex: Caminhão, Van, Passeio"
                  value={form.tipo}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      tipo: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className={camposLabel}>
                  Ano de fabricação
                </label>

                <input
                  type="number"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  className={`${camposInput} font-mono`}
                  value={form.ano}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ano: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div className="sm:col-span-2">
                <label className={camposLabel}>
                  Odômetro · KM atual
                </label>

                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    className={`${camposInput} pr-14 font-mono`}
                    placeholder="Ex: 85000"
                    value={form.km_atual}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        km_atual: Number(e.target.value),
                      })
                    }
                  />

                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                    KM
                  </span>
                </div>
              </div>

            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={fecharModal}
                disabled={salvando}
                className="rounded-xl border border-slate-700 bg-slate-800/60 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void salvarVeiculo()}
                disabled={salvando}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06251c] shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {salvando && (
                  <RefreshCw size={15} className="animate-spin" />
                )}

                {salvando ? 'Salvando...' : 'Salvar Veículo'}
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  )
}

function WrenchIcon() {
  return (
    <Fuel className="h-5 w-5 text-amber-400" />
  )
}
