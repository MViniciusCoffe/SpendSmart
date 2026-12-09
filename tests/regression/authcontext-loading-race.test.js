/**
 * @jest-environment jsdom
 */
jest.mock("@/services/authServices", () => ({
  authService: {
    getSession: jest.fn(),
    onAuthChange: jest.fn(),
    loginUser: jest.fn(),
    registerUser: jest.fn(),
    logoutUser: jest.fn()
  }
}))
jest.mock("@/services/profileService", () => ({
  profileService: {
    getProfile: jest.fn(),
    updateProfile: jest.fn(),
    deleteAccount: jest.fn()
  }
}))

import { act } from "react"
import { createRoot } from "react-dom/client"
import { AuthProvider, useAuth } from "@/contexts/AuthContext"
import { authService } from "@/services/authServices"
import { profileService } from "@/services/profileService"

// Regressão: corrida no AuthContext ao abrir uma rota privada pela URL (ou dar F5), achada no teste
// de aceitação dos use cases em 2026-11-29. A busca de perfil do fetchUser era descartada por uma
// mais nova (latestLoad), mas o finally dela baixava o loading mesmo assim. Por alguns milissegundos
// o contexto ficava com loading=false e user=null, o withAuth mandava para o /login e o login, ao
// ver o usuário logo depois, mandava para o /dashboard. Aparecia no next dev, onde o Strict Mode roda
// os efeitos duas vezes, mas dependia só da ordem em que as buscas terminam.
//
// A testing library não é usada: o createRoot e o act do próprio React bastam para registrar cada
// estado que o contexto publica (docs/decisoes/0032-jsdom-na-regressao.md).

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const usuario = { id: "usuario-a", email: "a@example.com" }

// Promessa resolvida pelo teste, para decidir a ordem em que as buscas de perfil terminam
const adiada = () => {
  let resolve
  const promise = new Promise(r => {
    resolve = r
  })
  return { promise, resolve }
}

let container
let root
let estados
let avisarMudanca

function Sonda() {
  const { user, loading } = useAuth()
  estados.push({ loading, user: user ? user.id : null })
  return null
}

const montar = async () => {
  await act(async () => {
    root.render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>
    )
  })
}

// Deixa rodar o setTimeout(0) com que o listener agenda a busca de perfil
const esvaziarTimers = () => act(() => new Promise(r => setTimeout(r, 0)))

const telaVaziaSemCarregar = e => e.loading === false && e.user === null

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, "error").mockImplementation(() => {})
  estados = []
  authService.onAuthChange.mockImplementation(cb => {
    avisarMudanca = cb
    return () => {}
  })
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  jest.restoreAllMocks()
})

describe("Regressão — loading do AuthContext com buscas de perfil concorrentes", () => {
  it("a busca vencida do fetchUser não publica loading=false com user=null", async () => {
    const primeira = adiada()
    const segunda = adiada()
    authService.getSession.mockResolvedValue({ user: usuario })
    profileService.getProfile
      .mockReturnValueOnce(primeira.promise)
      .mockReturnValueOnce(segunda.promise)

    // fetchUser começa a primeira busca de perfil
    await montar()
    expect(profileService.getProfile).toHaveBeenCalledTimes(1)

    // O supabase-js avisa SIGNED_IN ao restaurar a sessão: o listener agenda a segunda busca
    act(() => avisarMudanca("SIGNED_IN", { user: usuario }))
    await esvaziarTimers()
    expect(profileService.getProfile).toHaveBeenCalledTimes(2)

    // A primeira termina antes e é descartada; o contexto precisa continuar carregando
    await act(async () => primeira.resolve({ full_name: "Usuária A" }))
    expect(estados.some(telaVaziaSemCarregar)).toBe(false)

    await act(async () => segunda.resolve({ full_name: "Usuária A" }))
    expect(estados.some(telaVaziaSemCarregar)).toBe(false)
    expect(estados.at(-1)).toEqual({ loading: false, user: "usuario-a" })
  })

  it("sem sessão o loading cai com user=null, para o withAuth mandar ao login", async () => {
    authService.getSession.mockResolvedValue(null)

    await montar()

    expect(estados.at(-1)).toEqual({ loading: false, user: null })
    expect(profileService.getProfile).not.toHaveBeenCalled()
  })

  it("logout vindo de outra aba durante a carga encerra o loading sem usuário", async () => {
    const busca = adiada()
    authService.getSession.mockResolvedValue({ user: usuario })
    profileService.getProfile.mockReturnValueOnce(busca.promise)

    await montar()
    act(() => avisarMudanca("SIGNED_OUT", null))
    // A busca que estava no ar termina depois do logout e não pode trazer o usuário de volta
    await act(async () => busca.resolve({ full_name: "Usuária A" }))

    expect(estados.at(-1)).toEqual({ loading: false, user: null })
  })
})
