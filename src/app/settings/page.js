"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import withAuth from "@/components/withAuth.js"
import { PageContainer, PageHeader } from "@/components/layout"
import { Button, Input, Label, Card, Badge } from "@/components/ui"
import { ConfirmDialog } from "@/components/feedback"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/contexts/ToastContext"
import { profileService } from "@/services/profileService"
import styles from "./page.module.css"

const EMPTY_PROFILE = { full_name: "", birth_date: "", phone: "" }

// null do banco vira "" no campo controlado
const toForm = profile => ({
  full_name: profile?.full_name ?? "",
  birth_date: profile?.birth_date ?? "",
  phone: profile?.phone ?? ""
})

function SettingsPage() {
  const router = useRouter()
  // Save and log out through the context so the header and withAuth see it immediately
  const { logout, deleteAccount, updateProfile } = useAuth()
  const { error: toastError, success: toastSuccess } = useToast()

  // Valores gravados no banco (CA-003.01) e o que está nos campos. A senha nunca é preenchida
  const [saved, setSaved] = useState(EMPTY_PROFILE)
  const [form, setForm] = useState(EMPTY_PROFILE)
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const loadProfile = useCallback(async () => {
    try {
      const profile = toForm(await profileService.getProfile())
      setSaved(profile)
      setForm(profile)
      setLoadError(false)
    } catch (err) {
      console.error("[Fetch Profile Error]", err)
      setLoadError(true)
      toastError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [toastError])

  useEffect(() => {
    const timer = setTimeout(() => void loadProfile(), 0)
    return () => clearTimeout(timer)
  }, [loadProfile])

  // Só os campos alterados vão para o service: undefined lá quer dizer "não mexer"
  const changes = Object.fromEntries(
    Object.keys(EMPTY_PROFILE)
      .filter(field => form[field] !== saved[field])
      .map(field => [field, form[field]])
  )
  const hasChanges = Object.keys(changes).length > 0 || password !== ""
  const isSaveDisabled = isLoading || loadError || isSaving || !hasChanges

  const setField = field => e => setForm(prev => ({ ...prev, [field]: e.target.value }))

  const handleEdit = async e => {
    e.preventDefault()

    // Obrigatória no cadastro; o service ignora data vazia, então apagar aqui não teria efeito
    if (saved.birth_date && !form.birth_date) {
      toastError("Data de nascimento é obrigatória")
      return
    }

    setIsSaving(true)
    try {
      await updateProfile({ ...changes, ...(password ? { password } : {}) })
      toastSuccess("Alterações salvas com sucesso!")
      setPassword("")
      // Relê do banco: os campos passam a mostrar o que ficou gravado (nome sem espaços nas
      // pontas, telefone só com dígitos) e o botão volta a ficar desativado
      await loadProfile()
    } catch (error) {
      toastError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteConfirm = async () => {
    try {
      // The context also logs out, so the header and withAuth see the account is gone
      await deleteAccount()
    } catch (error) {
      toastError(error.message)
      return
    }

    toastSuccess("Conta excluída com sucesso.")
    router.replace("/login")
  }

  const handleLogout = async () => {
    await logout()
    router.replace("/login")
  }

  return (
    <>
      <PageContainer>
        <PageHeader title="Configurações" description="Gerencie seu perfil e sua conta" />
        <div className={styles.app_content}>
          <Card variant="default" className={styles.formCard}>
            <form onSubmit={handleEdit}>
              <h2 className={styles.content_h1}>Dados do perfil</h2>

              <div className={styles.form_group}>
                <Label htmlFor="full_name">Nome Completo</Label>
                <Input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={form.full_name}
                  onChange={setField("full_name")}
                  placeholder={isLoading ? "Carregando..." : "Seu nome completo"}
                  disabled={isLoading || loadError}
                  autoComplete="name"
                />
              </div>

              <div className={styles.form_group}>
                <Label htmlFor="password">Nova Senha</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Sua nova senha"
                  autoComplete="new-password"
                  aria-describedby="password-hint"
                />
                <p id="password-hint" className={styles.help_text}>
                  Deixe em branco para manter a senha atual. A nova precisa ter no mínimo 6
                  caracteres e ser diferente da atual.
                </p>
              </div>

              <div className={styles.form_group}>
                <Label htmlFor="birth_date">Data de Nascimento</Label>
                <Input
                  id="birth_date"
                  name="birth_date"
                  type="date"
                  value={form.birth_date}
                  onChange={setField("birth_date")}
                  disabled={isLoading || loadError}
                  autoComplete="bday"
                />
              </div>

              <div className={styles.form_group}>
                <Label htmlFor="phone">Telefone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={setField("phone")}
                  placeholder={isLoading ? "Carregando..." : "Seu telefone"}
                  maxLength={20}
                  disabled={isLoading || loadError}
                  autoComplete="tel"
                  aria-describedby="phone-hint"
                />
                <p id="phone-hint" className={styles.help_text}>
                  Opcional. Apague o número e salve para removê-lo.
                </p>
              </div>

              <div className={styles.button_group}>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSaveDisabled}
                  loading={isSaving}
                >
                  Salvar Alterações
                </Button>
                {hasChanges && !isSaving && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setForm(saved)
                      setPassword("")
                    }}
                  >
                    Descartar alterações
                  </Button>
                )}
              </div>

              <div className={styles.divider} />

              <div className={styles.danger_zone}>
                <h2 className={styles.danger_title}>Zona de Perigo</h2>
                <p className={styles.danger_description}>
                  As ações abaixo são irreversíveis. Por favor, tenha certeza antes de prosseguir.
                </p>

                <div className={styles.danger_actions}>
                  <Button variant="ghost" onClick={handleLogout}>
                    Sair da Conta
                  </Button>
                  <Button variant="danger" onClick={() => setShowDeleteConfirm(true)}>
                    Excluir Conta
                  </Button>
                </div>
              </div>
            </form>
          </Card>

          {/* Delete Confirmation Modal */}
          <ConfirmDialog
            open={showDeleteConfirm}
            title="Excluir Conta"
            confirmLabel="Excluir Minha Conta"
            onConfirm={handleDeleteConfirm}
            onCancel={() => setShowDeleteConfirm(false)}
          >
            <p>
              Tem certeza que deseja excluir sua conta? Todos os seus dados serão apagados para
              sempre. Esta ação não pode ser desfeita.
            </p>
          </ConfirmDialog>
        </div>
      </PageContainer>
    </>
  )
}

export default withAuth(SettingsPage)
