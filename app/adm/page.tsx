
'use client'

import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Truck,
} from 'lucide-react'

import { useAuth } from '@/app/contexts/AuthContext'

export default function AdminPage() {
  const router = useRouter()
  const { isAdmin, loading, login, logout, session } = useAuth()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState('')

  const acessoNegado = !loading && !!session && !isAdmin

  useEffect(() => {
    if (!loading && isAdmin) {
      router.replace('/')
    }
  }, [loading, isAdmin, router])

  const handleLogin = useCallback(async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    setErro('')
    setProcessando(true)

    const mensagemErro = await login(email.trim(), senha)

    if (mensagemErro) {
      setErro('Não foi possível autenticar. Verifique suas credenciais.')
      setProcessando(false)
      return
    }

    setSenha('')
    setProcessando(false)
  }, [email, senha, login])

  const handleLogout = async () => {
    setErro('')
    setProcessando(true)

    const mensagemErro = await logout()

    if (mensagemErro) {
      setErro('Não foi possível encerrar a sessão. Tente novamente.')
    } else {
      setEmail('')
      setSenha('')
    }

    setProcessando(false)
  }

  if (loading || isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-800 border-t-blue-500" />
          <p className="text-sm text-zinc-400">
            {isAdmin
              ? 'Redirecionando para o sistema...'
              : 'Verificando autenticação...'}
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050505] px-4 py-12 text-white">

      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-md">

        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 shadow-lg shadow-blue-950/30">
            <Truck size={32} className="text-blue-400" />
          </div>

          <h1 className="text-4xl font-black tracking-tight">
            LOGIX<span className="text-blue-500">FLOW</span>
          </h1>

          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">
            Gestão inteligente de frotas
          </p>

        </div>

        <section className="rounded-3xl border border-zinc-800 bg-zinc-950/95 p-6 shadow-2xl shadow-black/50 sm:p-9">

          <div className="mb-8">

            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck size={18} className="text-blue-400" />

              <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
                Área restrita
              </span>
            </div>

            <h2 className="text-2xl font-black text-white">
              Acesso administrativo
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Entre com suas credenciais para acessar o gerenciamento do LogixFlow.
            </p>

          </div>

          {acessoNegado && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4"
            >
              <p className="text-sm font-bold text-amber-400">
                Acesso administrativo não autorizado
              </p>

              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Esta conta está autenticada, mas não possui a permissão de administrador.
              </p>

              <button
                type="button"
                onClick={handleLogout}
                disabled={processando}
                className="mt-3 text-xs font-bold text-amber-400 underline underline-offset-4 hover:text-amber-300 disabled:opacity-50"
              >
                {processando ? 'Aguarde...' : 'Encerrar sessão'}
              </button>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label
                htmlFor="admin-email"
                className="mb-2 block text-sm font-semibold text-zinc-300"
              >
                E-mail administrativo
              </label>

              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Digite seu e-mail"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="admin-senha"
                className="mb-2 block text-sm font-semibold text-zinc-300"
              >
                Senha
              </label>

              <div className="relative">
                <input
                  id="admin-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={senha}
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha((atual) => !atual)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                >
                  {mostrarSenha
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>

            {erro && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={processando || !email.trim() || !senha}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LockKeyhole size={18} />

              {processando
                ? 'Autenticando...'
                : 'Entrar no painel administrativo'}
            </button>

          </form>

          <div className="mt-7 border-t border-zinc-800 pt-6">
            <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck size={15} className="text-emerald-500" />
              Ambiente protegido
            </div>
          </div>

        </section>

        <div className="mt-7 text-center">

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Voltar ao sistema público
          </Link>

          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.25em] text-zinc-700">
            AW TECHNOLOGY · LOGIXFLOW
          </p>

        </div>

      </div>
    </main>
  )
}
