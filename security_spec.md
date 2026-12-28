# Especificação de Segurança — Family Split

## 1. Invariantes de Dados
1. **Acesso fechado (sem cadastro aberto):** Somente usuários autenticados com e-mail verificado cadastrados como administrador (`gabriela.fagundes@navgar.com` ou `/admins/{uid}`) ou membro (`/members/{uid}`) podem ler ou gravar em `/families` e `/bills`.
2. **Isolamento de PII:** Nenhum e-mail, telefone ou endereço é armazenado em `/families` ou `/bills`. E-mails ficam exclusivamente em `/users/{uid}/private/info`, acessíveis apenas pelo próprio usuário ou administrador.
3. **Integridade referencial:** Toda despesa (`bills`) exige um `paidByFamilyId` existente em `/families`. Todo acerto (`type: 'settlement'`) exige `toFamilyId` existente em `/families`.
4. **Valores seguros:** Valores monetários (`amountCents`) são inteiros positivos entre `1` (R$ 0,01) e `100000000` (R$ 1.000.000,00).
5. **Imutabilidade e carimbo de servidor:** `createdAt` e `createdByUid` são imutáveis após criação; `createdAt` e `updatedAt` devem coincidir com `request.time`.
6. **Privilégio mínimo em famílias:** Somente administradores podem criar/remover famílias ou alterar `role`, `ownerUid` e `active`. Um adulto membro só pode editar `name`, `adultName`, `kidsCount` e `updatedAt` da própria família (`ownerUid == request.auth.uid`).

## 2. "Dirty Dozen" — 12 Payloads Maliciosos Testados
1. **Unauthenticated read on `/families`** — rejeitado (`isMember()` falso).
2. **Unverified admin email spoof** (`email == 'gabriela.fagundes@navgar.com'`, `email_verified == false`) — rejeitado (`email_verified == true` obrigatório).
3. **Shadow field on `/bills` create** (campo extra `isPaid: true` ou `adminOverride: true`) — rejeitado por `keys().hasOnly(...)`.
4. **Identity spoofing on `/bills` create** (`createdByUid` diferente de `request.auth.uid`) — rejeitado.
5. **Orphan bill create** (`paidByFamilyId: "familia-inexistente"`) — rejeitado por `exists(/families/...)`.
6. **Negative or zero amount** (`amountCents: -5000` ou `0`) — rejeitado.
7. **Oversized ID poisoning** (`billId` de 1500 caracteres ou com espaços/símbolos) — rejeitado por `isValidId()`.
8. **Privilege escalation on `/families` update** (membro alterando `role: "admin"` ou `ownerUid`) — rejeitado por `affectedKeys().hasOnly(...)`.
9. **Client timestamp forgery** (`createdAt` no passado/futuro diferente de `request.time`) — rejeitado.
10. **Other user editing foreign bill** (membro tentando editar `bills` criado por outro UID sem ser admin) — rejeitado.
11. **PII leak attempt** (membro tentando `get` em `/users/{outroUid}/private/info`) — rejeitado.
12. **Blanket list / invalid map size** (mapa `participants` com mais de 30 entradas ou `notes` com mais de 500 caracteres) — rejeitado.
