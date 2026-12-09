/**
 * Limite de requisições por IP, em memória, com janela deslizante.
 *
 * Protege o /api/status: rota pública em que cada chamada dispara quatro checagens (banco, Auth,
 * /api/health e a vercel.com). O cache do CDN (s-maxage) não segura quem varia a query string
 * (?x=1, ?x=2...), e cada variação executa a função de novo. Sem limite, um IP só faria o app
 * martelar o Supabase.
 *
 * Decisões:
 * - Janela deslizante (guarda o horário de cada requisição aceita na última janela): a janela fixa
 *   deixaria passar o dobro do limite na virada do minuto (60 no fim de um, 60 no começo do outro).
 * - Em memória: a documentação do Next.js avisa que cada instância conta separado e zera ao
 *   reiniciar. Na Vercel, com várias instâncias, o limite vale por instância; a proteção global
 *   seria um armazenamento compartilhado ou o firewall da Vercel (docs/arquitetura/convencoes-de-codigo.md).
 * - O IP vem do x-forwarded-for, que a Vercel sobrescreve com o IP real do cliente (o cliente não
 *   consegue falsificar). Fora da Vercel o header chega como o cliente mandou; no local isso só
 *   serve para os testes simularem IPs diferentes.
 * - O mapa tem tamanho máximo: muitos IPs diferentes não estouram a memória da instância.
 *
 * @param {{ limit: number, windowMs: number, maxKeys?: number, now?: () => number }} options
 */
export function createRateLimiter({ limit, windowMs, maxKeys = 10_000, now = Date.now }) {
  // IP → horários das requisições aceitas dentro da janela, do mais antigo para o mais novo
  const hits = new Map()

  function recent(key, agora) {
    const lista = (hits.get(key) ?? []).filter(t => agora - t < windowMs)
    if (lista.length) hits.set(key, lista)
    else hits.delete(key)
    return lista
  }

  // Mapa cheio: descarta pela frente. Como cada requisição aceita reinsere o IP no fim, a frente
  // tem os IPs parados há mais tempo, e os que já saíram da janela vão embora antes dos ativos
  function liberarEspaco() {
    for (const key of hits.keys()) {
      if (hits.size < maxKeys) break
      hits.delete(key)
    }
  }

  /**
   * Registra uma requisição do IP e diz se ela passa.
   * @returns {{ allowed: boolean, remaining: number, retryAfterSeconds: number }}
   */
  function check(key) {
    const agora = now()
    const lista = recent(key, agora)

    if (lista.length >= limit) {
      // Libera quando a requisição mais antiga da janela sair dela
      const retryAfterSeconds = Math.max(1, Math.ceil((lista[0] + windowMs - agora) / 1000))
      return { allowed: false, remaining: 0, retryAfterSeconds }
    }

    if (!hits.has(key) && hits.size >= maxKeys) liberarEspaco()
    // Reinsere no fim (ordem que o liberarEspaco usa)
    hits.delete(key)
    hits.set(key, [...lista, agora])
    return { allowed: true, remaining: limit - lista.length - 1, retryAfterSeconds: 0 }
  }

  return { check }
}

/**
 * IP do cliente: o primeiro do x-forwarded-for (o original, quando há proxies no caminho), depois o
 * x-real-ip. Sem nenhum dos dois, todas as requisições caem numa chave só, "desconhecido": limitar
 * todo mundo junto é melhor que não limitar ninguém.
 * @param {Request} request
 */
export function clientIp(request) {
  const encaminhado = request.headers.get("x-forwarded-for")?.split(",")[0].trim()
  return encaminhado || request.headers.get("x-real-ip")?.trim() || "desconhecido"
}
