-- Categorias padrão para cada conta (#116): "Receitas gerais" (income) e "Despesas gerais" (expense).
--
-- Sugestão do professor (03/12/2026): uma conta nova consegue registrar a primeira transação sem
-- antes ter que criar uma categoria. Nomes gerais, que não repetem o rótulo de tipo que a tela já
-- mostra ("Receita"/"Despesa"); cores de sucesso e erro dos design tokens (#10B981, #EF4444), em
-- maiúsculas como o validador de cor grava. As duas se comportam como qualquer outra categoria:
-- podem ser editadas e excluídas.
--
-- Dois passos, nesta ordem:
-- 1. o trigger de cadastro passa a criar as categorias junto do perfil (contas novas);
-- 2. backfill: as contas que já existem recebem as mesmas categorias (contas antigas).
--
-- A ordem importa. Com o backfill antes, uma conta criada entre os dois passos ficaria sem
-- categoria: o backfill já teria passado e o trigger ainda seria o antigo. A migration roda numa
-- transação só, então os dois passos valem juntos.
--
-- A lista das categorias aparece duas vezes (no trigger e no backfill). Uma função auxiliar
-- chamável evitaria a repetição, mas seria mais um ponto de entrada SECURITY DEFINER a proteger;
-- o teste de integração confere que os dois caminhos criam as mesmas categorias.

-- 1. Contas novas. Mesmo corpo da versão anterior (20261117144356), mais o INSERT das categorias,
--    na mesma transação do cadastro: se ele falhar, o cadastro inteiro falha, como com o perfil.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  nome text := nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), '');
BEGIN
  IF nome IS NULL THEN
    RAISE EXCEPTION 'full_name é obrigatório nos metadados do usuário'
      USING ERRCODE = '23502';
  END IF;

  INSERT INTO public.profiles (id, full_name, birth_date, phone)
  VALUES (
    NEW.id,
    nome,
    nullif(NEW.raw_user_meta_data ->> 'birth_date', '')::date,
    nullif(btrim(NEW.raw_user_meta_data ->> 'phone'), '')
  );

  INSERT INTO public.categories (user_id, name, type, color)
  VALUES
    (NEW.id, 'Receitas gerais', 'income', '#10B981'),
    (NEW.id, 'Despesas gerais', 'expense', '#EF4444')
  ON CONFLICT (user_id, name, type) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 2. Backfill das contas que já existiam: cada conta de auth.users (o alvo da FK de categories,
--    onde estão todas as contas que podem ter categoria) recebe as duas categorias. Um INSERT por
--    categoria, e não um CROSS JOIN com a lista: o pg-mem dos testes não implementa CROSS JOIN.
--
--    ON CONFLICT DO NOTHING deixa o backfill idempotente e respeita o que a conta já tem:
--    - quem já criou uma categoria com o mesmo nome e tipo não ganha duplicata nem erro 23505;
--    - categoria padrão excluída não volta: o soft delete mantém a linha (com deleted_at), e a
--      unique (user_id, name, type) vale também para ela.
DO $$
BEGIN
    IF to_regclass('auth.users') IS NOT NULL THEN
        INSERT INTO public.categories (user_id, name, type, color)
        SELECT u.id, 'Receitas gerais', 'income', '#10B981' FROM auth.users u
        ON CONFLICT (user_id, name, type) DO NOTHING;

        INSERT INTO public.categories (user_id, name, type, color)
        SELECT u.id, 'Despesas gerais', 'expense', '#EF4444' FROM auth.users u
        ON CONFLICT (user_id, name, type) DO NOTHING;
    END IF;
END
$$;
