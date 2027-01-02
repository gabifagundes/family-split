import { createContext, useContext, type ReactNode } from 'react';
import {
  LANGUAGE_OPTIONS,
  isLanguageCode,
  type BillCategory,
  type LanguageCode,
  type ParticipationMode,
} from '../types';

export const LANGUAGE_STORAGE_KEY = 'family-split-lang';

export function getInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguageCode(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'pt';
}

export function getHtmlLang(language: LanguageCode): string {
  return LANGUAGE_OPTIONS.find((opt) => opt.value === language)?.htmlLang ?? 'pt-BR';
}

export interface Translations {
  common: {
    loading: string;
    checkingAccess: string;
    save: string;
    saving: string;
    cancel: string;
    confirm: string;
    close: string;
    edit: string;
    delete: string;
    remove: string;
    wait: string;
    copy: string;
    copied: string;
    signOut: string;
    language: string;
    lightMode: string;
    darkMode: string;
    switchToLight: string;
    switchToDark: string;
    familyFallback: string;
    adminRole: string;
    memberRole: string;
    inactive: string;
    noKids: string;
    oneKid: string;
    kidsCount: (n: number) => string;
    onePerson: string;
    peopleCount: (n: number) => string;
    oneShare: string;
    sharesCount: (n: number) => string;
  };
  nav: {
    label: string;
    home: string;
    activity: string;
    add: string;
    balances: string;
    profile: string;
    summary: string;
    expenses: string;
    history: string;
    account: string;
    admin: string;
    footer: string;
    offlineWarning: string;
    back: string;
  };
  categories: Record<BillCategory, string>;
  participation: Record<ParticipationMode, string>;
  participationShort: Record<ParticipationMode, string>;
  toasts: {
    signedIn: string;
    signedOut: string;
    signOutError: string;
    verificationSent: string;
    emailVerified: string;
    emailNotVerifiedYet: string;
    statusRefreshError: string;
    uidCopied: string;
    copyError: string;
    expenseUpdated: string;
    expenseSaved: string;
    expenseDeleted: string;
    settlementDeleted: string;
    settlementSaved: string;
    invalidAmount: string;
    passwordUpdated: string;
    emailUnavailable: string;
    familyUpdated: string;
    familyCreated: string;
    familyDeleted: string;
    languageUpdated: string;
    languageSaveError: string;
  };
  auth: {
    loginSubtitle: string;
    signInTitle: string;
    signInHint: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    signInButton: string;
    signingIn: string;
    footerNote: string;
    verifyTitle: string;
    verifyBody: (email: string) => { before: string; after: string };
    verifyCheck: string;
    verifyChecking: string;
    verifyResend: string;
    verifySending: string;
    noAccessTitle: string;
    noAccessBody: string;
    yourUid: string;
    retryAccess: string;
    errors: {
      invalidCredential: string;
      invalidEmail: string;
      tooManyRequests: string;
      userDisabled: string;
      networkFailed: string;
      operationNotAllowed: string;
      requiresRecentLogin: string;
      weakPassword: string;
      genericAuth: string;
      quotaExceeded: string;
      permissionDenied: string;
      offline: string;
      genericSave: string;
    };
  };
  summary: {
    ariaLabel: string;
    onePersonDetail: string;
    familyPeopleDetail: (people: number, kids: number) => string;
    toReceive: string;
    youOwe: string;
    allSettled: string;
    paidInExpenses: string;
    yourShare: string;
    groupSummary: string;
    adminHint: string;
    unlinkedHint: string;
    activeFamiliesInline: (count: number) => string;
    totalSpent: string;
    expensesCount: string;
    activeFamilies: string;
    peopleInGroup: string;
    yourPendingTitle: string;
    youPayTo: (receiver: string) => string;
    owesYou: (payer: string) => string;
    recentExpenses: string;
    viewAll: string;
    noExpensesYet: string;
    addFirstExpense: string;
    showMonthlyChart: string;
    hideMonthlyChart: string;
    groupOverviewLine: (families: number, people: number) => string;
  };
  expenseForm: {
    emptyTitle: string;
    emptyBody: string;
    createTitle: string;
    editTitle: string;
    subtitle: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    amountLabel: string;
    dateLabel: string;
    categoryLabel: string;
    categoryAria: string;
    payerLabel: string;
    payerPlaceholder: string;
    payerAria: string;
    splitTitle: string;
    totalPeople: (n: number) => string;
    perPerson: (formatted: string) => string;
    allWithKids: string;
    adultsOnly: string;
    customSelection: string;
    splitPreviewTitle: string;
    participationAria: (familyName: string) => string;
    selectAtLeastOne: string;
    excludedSettledNote: (names: string) => string;
    includeSettled: string;
    hideSettled: string;
    settledUserTitle: string;
    settledUserBody: string;
    notesLabel: string;
    notesPlaceholder: string;
    cancelEdit: string;
    saveExpense: string;
    saveChanges: string;
  };
  balances: {
    title: string;
    subtitle: string;
    emptyFamilies: string;
    yourFamilyBadge: string;
    receive: string;
    pay: string;
    settled: string;
    pendingTitle: string;
    pendingSubtitle: string;
    yourPaymentsTitle: string;
    otherPaymentsTitle: string;
    nonePending: string;
    registerPayment: string;
    dialogTitle: string;
    dialogDescription: (from: string, to: string) => string;
    confirmWarning: string;
    confirmPayment: string;
    amountPaidLabel: string;
    paymentDateLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
  };
  chart: {
    title: string;
    subtitle: string;
    groupTotal: string;
    yourFamily: string;
    empty: string;
  };
  bills: {
    title: string;
    countSubtitle: (count: number) => string;
    filterGroupAria: string;
    filterAll: string;
    filterExpenses: string;
    filterSettlements: string;
    searchPlaceholder: string;
    searchAria: string;
    monthFilterAria: string;
    allMonths: string;
    emptyNone: string;
    emptyFiltered: string;
    settlementLine: (payer: string, receiver: string) => string;
    paidByLine: (payer: string) => string;
    splitHeader: (shares: number) => string;
    settlementDetail: (payer: string, receiver: string) => string;
    notesPrefix: string;
    deleteSettlementTitle: string;
    deleteExpenseTitle: string;
    deleteDescription: (title: string, amount: string) => string;
    confirmDelete: string;
    readOnlyHint: string;
  };
  account: {
    languageTitle: string;
    languageSubtitle: string;
    languageDescription: string;
    languageLabel: string;
    languageHint: string;
    passwordTitle: string;
    passwordSubtitle: (email: string) => string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    updatePassword: string;
    updatingPassword: string;
    adminTitle: string;
    adminSubtitle: string;
    adminHelper: {
      before: string;
      after: string;
    };
    familyNameLabel: string;
    familyNamePlaceholder: string;
    adultNameLabel: string;
    adultNamePlaceholder: string;
    kidsCountLabel: string;
    ownerUidLabel: string;
    useMyUid: string;
    ownerUidPlaceholder: string;
    roleLabel: string;
    roleAria: string;
    memberLanguageLabel: string;
    memberLanguageAria: string;
    activeCheckbox: string;
    createFamily: string;
    saveFamily: string;
    registeredFamilies: (count: number) => string;
    uidLinked: string;
    uidNotLinked: string;
    deleteFamilyTitle: string;
    deleteFamilyDescription: (name: string) => string;
    confirmRemove: string;
    appearanceTitle: string;
    appearanceHint: string;
    installAppTitle: string;
    installAppSubtitle: string;
    installAppButton: string;
    iosInstallTitle: string;
    iosInstallIntro: string;
    iosInstallStep1: string;
    iosInstallStep2: string;
    iosInstallNote: string;
    gotIt: string;
  };
  errorBoundary: {
    title: string;
    fallback: string;
    reload: string;
  };
  validation: {
    emailRequired: string;
    emailInvalid: string;
    emailTooLong: string;
    passwordMin: string;
    currentPasswordRequired: string;
    newPasswordMin: string;
    passwordTooLong: string;
    confirmPasswordRequired: string;
    passwordsMismatch: string;
    passwordSameAsCurrent: string;
    minChars: (n: number) => string;
    maxChars: (n: number) => string;
    validNumber: string;
    integerNumber: string;
    nonNegative: string;
    maxKids: (n: number) => string;
    uidTooLong: string;
    uidPattern: string;
    titleRequired: string;
    amountRequired: string;
    amountRange: string;
    payerRequired: string;
    dateInvalid: string;
    fromFamilyRequired: string;
    toFamilyRequired: string;
    familiesMustDiffer: string;
  };
}

const MONTH_NAMES: Record<LanguageCode, string[]> = {
  pt: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  pt: {
    common: {
      loading: 'Carregando...',
      checkingAccess: 'Verificando acesso ao grupo...',
      save: 'Salvar',
      saving: 'Salvando...',
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      close: 'Fechar',
      edit: 'Editar',
      delete: 'Excluir',
      remove: 'Remover',
      wait: 'Aguarde...',
      copy: 'Copiar',
      copied: 'Copiado',
      signOut: 'Sair',
      language: 'Idioma',
      lightMode: 'Modo claro',
      darkMode: 'Modo escuro',
      switchToLight: 'Mudar para modo claro',
      switchToDark: 'Mudar para modo escuro',
      familyFallback: 'Família',
      adminRole: 'Administrador',
      memberRole: 'Membro',
      inactive: 'inativa',
      noKids: 'sem crianças',
      oneKid: '1 criança',
      kidsCount: (n) => `${n} crianças`,
      onePerson: '1 pessoa',
      peopleCount: (n) => `${n} pessoas`,
      oneShare: '1 cota',
      sharesCount: (n) => `${n} cotas`,
    },
    nav: {
      label: 'Navegação principal',
      home: 'Início',
      activity: 'Extrato',
      add: 'Nova',
      balances: 'Saldos',
      profile: 'Perfil',
      summary: 'Resumo',
      expenses: 'Despesas',
      history: 'Histórico',
      account: 'Conta',
      admin: 'Admin',
      footer: 'Family Split · Divisão justa por pessoa em reais (R$)',
      offlineWarning:
        'Sem conexão. Os saldos podem estar desatualizados e novos lançamentos estão desativados até voltar a internet.',
      back: 'Voltar',
    },
    categories: {
      alimentacao: 'Alimentação',
      hospedagem: 'Hospedagem',
      transporte: 'Transporte',
      lazer: 'Lazer',
      saude: 'Saúde',
      casa: 'Casa',
      outros: 'Outros',
      acerto: 'Acerto',
    },
    participation: {
      with_kids: 'Adulto + crianças',
      adult_only: 'Só o adulto',
      out: 'Fora',
    },
    participationShort: {
      with_kids: '+ Crianças',
      adult_only: 'Só adulto',
      out: 'Fora',
    },
    toasts: {
      signedIn: 'Entrada realizada com sucesso.',
      signedOut: 'Você saiu da sua conta.',
      signOutError: 'Não foi possível encerrar a sessão.',
      verificationSent: 'E-mail de verificação enviado.',
      emailVerified: 'E-mail verificado com sucesso.',
      emailNotVerifiedYet:
        'O e-mail ainda não aparece como verificado. Abra o link recebido na caixa de entrada.',
      statusRefreshError: 'Não foi possível atualizar o status. Tente novamente.',
      uidCopied: 'Código UID copiado.',
      copyError: 'Não foi possível copiar automaticamente.',
      expenseUpdated: 'Despesa atualizada.',
      expenseSaved: 'Despesa salva.',
      expenseDeleted: 'Despesa excluída.',
      settlementDeleted: 'Acerto excluído.',
      settlementSaved: 'Pagamento registrado.',
      invalidAmount: 'Informe um valor válido em reais.',
      passwordUpdated: 'Senha alterada com sucesso.',
      emailUnavailable: 'E-mail não disponível nesta conta.',
      familyUpdated: 'Família atualizada.',
      familyCreated: 'Família cadastrada.',
      familyDeleted: 'Família removida.',
      languageUpdated: 'Idioma atualizado.',
      languageSaveError: 'Não foi possível salvar a preferência de idioma.',
    },
    auth: {
      loginSubtitle:
        'Divisão de despesas entre famílias em reais (R$). Acesso exclusivo para adultos cadastrados pelo administrador.',
      signInTitle: 'Entrar na sua conta',
      signInHint: 'Não há cadastro aberto. Solicite seu acesso ao administrador do grupo.',
      emailLabel: 'E-mail',
      emailPlaceholder: 'adulto@exemplo.com',
      passwordLabel: 'Senha',
      passwordPlaceholder: 'Sua senha',
      showPassword: 'Mostrar senha',
      hidePassword: 'Ocultar senha',
      signInButton: 'Entrar',
      signingIn: 'Entrando...',
      footerNote: 'Cada adulto responde pelas suas crianças. Crianças não acessam o aplicativo.',
      verifyTitle: 'Confirme seu e-mail',
      verifyBody: () => ({
        before: 'Para proteger as contas do grupo, o acesso é liberado após confirmar o endereço',
        after: '.',
      }),
      verifyCheck: 'Já verifiquei, atualizar',
      verifyChecking: 'Verificando...',
      verifyResend: 'Reenviar e-mail de verificação',
      verifySending: 'Enviando...',
      noAccessTitle: 'Aguardando vínculo com sua família',
      noAccessBody:
        'Sua conta foi autenticada, mas ainda não foi vinculada a uma família pelo administrador do grupo. Envie o código abaixo para que ele libere seu acesso.',
      yourUid: 'Seu código UID',
      retryAccess: 'Verificar novamente',
      errors: {
        invalidCredential: 'E-mail ou senha incorretos.',
        invalidEmail: 'Informe um endereço de e-mail válido.',
        tooManyRequests: 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.',
        userDisabled: 'Esta conta foi desativada pelo administrador.',
        networkFailed: 'Sem conexão com a internet. Verifique sua rede e tente novamente.',
        operationNotAllowed:
          'O login por e-mail e senha ainda não está ativado no Console do Firebase (Authentication → Sign-in method → E-mail/senha).',
        requiresRecentLogin: 'Por segurança, informe sua senha atual para concluir a alteração.',
        weakPassword: 'Escolha uma senha mais forte (mínimo de 6 caracteres).',
        genericAuth: 'Não foi possível concluir a autenticação. Tente novamente.',
        quotaExceeded:
          'Cota diária gratuita do Firestore atingida. A cota é renovada à meia-noite (horário do Pacífico).',
        permissionDenied:
          'Sem permissão para esta ação. Confirme se seu e-mail foi verificado e se sua conta está cadastrada no grupo.',
        offline: 'Sem conexão com o banco de dados. Tente novamente em instantes.',
        genericSave: 'Não foi possível salvar os dados. Tente novamente.',
      },
    },
    summary: {
      ariaLabel: 'Resumo da família',
      onePersonDetail: '1 pessoa (1 adulto)',
      familyPeopleDetail: (people, kids) =>
        `${people} pessoas (1 adulto + ${kids} ${kids === 1 ? 'criança' : 'crianças'})`,
      toReceive: 'Você tem a receber',
      youOwe: 'Você deve ao grupo',
      allSettled: 'Tudo quitado',
      paidInExpenses: 'Pago em despesas',
      yourShare: 'Sua parte no grupo',
      groupSummary: 'Resumo do grupo',
      adminHint:
        'Cadastre as famílias na seção abaixo e vincule seu UID à sua família para ver seu saldo individual aqui.',
      unlinkedHint: 'Sua conta ainda não está vinculada a uma família ativa.',
      activeFamiliesInline: (count) =>
        `${count} ${count === 1 ? 'família ativa' : 'famílias ativas'}`,
      totalSpent: 'Total gasto',
      expensesCount: 'Despesas lançadas',
      activeFamilies: 'Famílias ativas',
      peopleInGroup: 'Pessoas no grupo',
      yourPendingTitle: 'Seus pagamentos pendentes',
      youPayTo: (receiver) => `Você paga para ${receiver}`,
      owesYou: (payer) => `${payer} paga para você`,
      recentExpenses: 'Despesas recentes',
      viewAll: 'Ver tudo',
      noExpensesYet: 'Nenhuma despesa lançada ainda.',
      addFirstExpense: 'Adicionar despesa',
      showMonthlyChart: 'Ver gráfico de gastos por mês',
      hideMonthlyChart: 'Ocultar gráfico mensal',
      groupOverviewLine: (families, people) =>
        `${families} ${families === 1 ? 'família' : 'famílias'} · ${people} ${people === 1 ? 'pessoa' : 'pessoas'}`,
    },
    expenseForm: {
      emptyTitle: 'Lançar despesa',
      emptyBody:
        'Cadastre pelo menos uma família ativa na seção de administração para começar a registrar despesas.',
      createTitle: 'Lançar despesa',
      editTitle: 'Editar despesa',
      subtitle: 'A divisão é por pessoa (cada criança conta igual a um adulto).',
      descriptionLabel: 'Descrição',
      descriptionPlaceholder: 'Ex.: Mercado da viagem, Pizza, Aluguel da casa',
      amountLabel: 'Valor (R$)',
      dateLabel: 'Data',
      categoryLabel: 'Categoria',
      categoryAria: 'Categoria da despesa',
      payerLabel: 'Quem pagou',
      payerPlaceholder: 'Selecione a família',
      payerAria: 'Família que pagou',
      splitTitle: 'Quem entra na divisão',
      totalPeople: (n) => `${n} ${n === 1 ? 'pessoa no total' : 'pessoas no total'}`,
      perPerson: (formatted) => `${formatted} por pessoa`,
      allWithKids: 'Todos + crianças',
      adultsOnly: 'Só adultos',
      customSelection: 'Personalizado',
      splitPreviewTitle: 'Prévia da divisão',
      participationAria: (name) => `Participação de ${name}`,
      selectAtLeastOne: 'Selecione pelo menos uma família para dividir a despesa.',
      excludedSettledNote: (names) => `Fora de novas despesas (já quitaram): ${names}.`,
      includeSettled: 'Incluir',
      hideSettled: 'Ocultar',
      settledUserTitle: 'Contas quitadas',
      settledUserBody:
        'Sua família já pagou os acertos pendentes e não está mais lançando novas despesas. Você continua com acesso ao histórico, saldos e perfil.',
      notesLabel: 'Observações (opcional)',
      notesPlaceholder: 'Ex.: Cupom no grupo, inclui bebidas',
      cancelEdit: 'Cancelar edição',
      saveExpense: 'Salvar despesa',
      saveChanges: 'Salvar alterações',
    },
    balances: {
      title: 'Saldos de todos',
      subtitle: 'Valores positivos indicam quem tem a receber; negativos indicam quem deve.',
      emptyFamilies: 'Nenhuma família cadastrada ainda.',
      yourFamilyBadge: 'sua família',
      receive: 'A receber',
      pay: 'A pagar',
      settled: 'Quitado',
      pendingTitle: 'Pagamentos pendentes',
      pendingSubtitle: 'Sugestão com o menor número de transferências para zerar as contas.',
      yourPaymentsTitle: 'Seus pagamentos',
      otherPaymentsTitle: 'Outros pagamentos do grupo',
      nonePending: 'Nenhum pagamento pendente. Todos os saldos estão quitados.',
      registerPayment: 'Registrar pagamento',
      dialogTitle: 'Registrar pagamento',
      dialogDescription: (from, to) => `Confirmar transferência de ${from} para ${to}.`,
      confirmWarning:
        'Confira o valor e a data antes de confirmar. Esse registro atualiza imediatamente os saldos do grupo.',
      confirmPayment: 'Confirmar pagamento',
      amountPaidLabel: 'Valor pago (R$)',
      paymentDateLabel: 'Data do pagamento',
      notesLabel: 'Comprovante / observação (opcional)',
      notesPlaceholder: 'Ex.: Pix enviado',
    },
    chart: {
      title: 'Gastos por mês',
      subtitle: 'Acompanhamento mensal das despesas compartilhadas (acertos não entram no total).',
      groupTotal: 'Total do grupo',
      yourFamily: 'Sua família',
      empty: 'Lance sua primeira despesa para visualizar o gráfico de gastos por mês.',
    },
    bills: {
      title: 'Contas e histórico',
      countSubtitle: (count) =>
        `${count} ${count === 1 ? 'registro encontrado' : 'registros encontrados'}. Toque em um item para ver detalhes, editar ou excluir.`,
      filterGroupAria: 'Filtrar tipo de lançamento',
      filterAll: 'Todas',
      filterExpenses: 'Despesas',
      filterSettlements: 'Acertos',
      searchPlaceholder: 'Buscar por descrição, família ou categoria...',
      searchAria: 'Buscar contas',
      monthFilterAria: 'Filtrar por mês',
      allMonths: 'Todos os meses',
      emptyNone:
        'Nenhuma conta lançada ainda. Use o formulário acima para registrar a primeira despesa.',
      emptyFiltered: 'Nenhum registro encontrado com os filtros selecionados.',
      settlementLine: (payer, receiver) => `${payer} pagou para ${receiver}`,
      paidByLine: (payer) => `Pago por ${payer}`,
      splitHeader: (shares) =>
        `Divisão por família (${shares} ${shares === 1 ? 'pessoa' : 'pessoas'})`,
      settlementDetail: (payer, receiver) =>
        `Pagamento de acerto registrado entre ${payer} e ${receiver}.`,
      notesPrefix: 'Observação:',
      deleteSettlementTitle: 'Excluir acerto?',
      deleteExpenseTitle: 'Excluir despesa?',
      deleteDescription: (title, amount) =>
        `Tem certeza de que deseja excluir "${title}" (${amount})? Os saldos serão recalculados imediatamente.`,
      confirmDelete: 'Sim, excluir',
      readOnlyHint: 'Apenas quem lançou ou um administrador pode editar ou excluir este registro.',
    },
    account: {
      languageTitle: 'Idioma',
      languageSubtitle: 'Preferência salva nos dados do seu usuário',
      languageDescription:
        'Escolha em qual idioma deseja ver o aplicativo. Sua preferência fica vinculada à sua conta.',
      languageLabel: 'Idioma da conta',
      languageHint: 'Disponível em Português, Inglês e Alemão.',
      passwordTitle: 'Troca de senha',
      passwordSubtitle: (email) => `Conta conectada: ${email}`,
      currentPassword: 'Senha atual',
      newPassword: 'Nova senha',
      confirmPassword: 'Confirmar nova senha',
      updatePassword: 'Atualizar senha',
      updatingPassword: 'Atualizando...',
      adminTitle: 'Cadastro de famílias',
      adminSubtitle: 'Área exclusiva do administrador · Gerenciar adultos, crianças, idiomas e acessos',
      adminHelper: {
        before:
          'Como não há cadastro aberto, crie o login do adulto (e-mail e senha) no Console do Firebase → Authentication → Users e cole o ',
        after:
          ' dele abaixo para vincular à família. E-mails não ficam visíveis para as outras famílias.',
      },
      familyNameLabel: 'Nome da família',
      familyNamePlaceholder: 'Ex.: Família Silva',
      adultNameLabel: 'Adulto responsável',
      adultNamePlaceholder: 'Ex.: Ana Silva',
      kidsCountLabel: 'Quantidade de crianças',
      ownerUidLabel: 'UID do adulto (opcional)',
      useMyUid: 'Usar meu UID',
      ownerUidPlaceholder: 'Cole o UID do Firebase Auth',
      roleLabel: 'Perfil',
      roleAria: 'Perfil da família',
      memberLanguageLabel: 'Idioma do membro',
      memberLanguageAria: 'Idioma do membro da família',
      activeCheckbox: 'Família ativa no grupo',
      createFamily: 'Cadastrar família',
      saveFamily: 'Salvar família',
      registeredFamilies: (count) => `Famílias cadastradas (${count})`,
      uidLinked: 'UID vinculado',
      uidNotLinked: 'Sem UID vinculado',
      deleteFamilyTitle: 'Remover família?',
      deleteFamilyDescription: (name) =>
        `Tem certeza de que deseja remover "${name}"? Para manter o histórico intacto, prefira apenas desativá-la editando o cadastro.`,
      confirmRemove: 'Sim, remover',
      appearanceTitle: 'Aparência',
      appearanceHint: 'Escolha entre tema claro e escuro.',
      installAppTitle: 'Adicionar à tela inicial',
      installAppSubtitle: 'Use o Family Split como app no iPhone.',
      installAppButton: 'Como instalar',
      iosInstallTitle: 'Instalar no iPhone',
      iosInstallIntro: 'No Safari, adicione o Family Split à tela de início em dois passos:',
      iosInstallStep1: 'Toque no botão Compartilhar na barra do Safari.',
      iosInstallStep2: 'Role e toque em "Adicionar à Tela de Início".',
      iosInstallNote: 'Depois disso, o app abre em tela cheia como um aplicativo.',
      gotIt: 'Entendi',
    },
    errorBoundary: {
      title: 'Algo não saiu como esperado',
      fallback: 'Ocorreu um erro inesperado ao carregar a página.',
      reload: 'Recarregar página',
    },
    validation: {
      emailRequired: 'Informe seu e-mail.',
      emailInvalid: 'Informe um e-mail válido.',
      emailTooLong: 'E-mail muito longo.',
      passwordMin: 'A senha deve ter pelo menos 6 caracteres.',
      currentPasswordRequired: 'Informe sua senha atual.',
      newPasswordMin: 'A nova senha deve ter pelo menos 6 caracteres.',
      passwordTooLong: 'Senha muito longa.',
      confirmPasswordRequired: 'Confirme a nova senha.',
      passwordsMismatch: 'As senhas não coincidem.',
      passwordSameAsCurrent: 'A nova senha deve ser diferente da senha atual.',
      minChars: (n) => `Mínimo de ${n} caracteres.`,
      maxChars: (n) => `Máximo de ${n} caracteres.`,
      validNumber: 'Informe um número válido.',
      integerNumber: 'Use um número inteiro.',
      nonNegative: 'Não pode ser negativo.',
      maxKids: (n) => `Máximo de ${n} crianças.`,
      uidTooLong: 'UID muito longo.',
      uidPattern: 'UID deve conter apenas letras, números, _ ou -.',
      titleRequired: 'Descreva a despesa (mínimo 2 caracteres).',
      amountRequired: 'Informe o valor em reais.',
      amountRange: 'Informe um valor válido entre R$ 0,01 e R$ 1.000.000,00.',
      payerRequired: 'Selecione qual família pagou.',
      dateInvalid: 'Escolha uma data válida.',
      fromFamilyRequired: 'Selecione quem pagou.',
      toFamilyRequired: 'Selecione quem recebeu.',
      familiesMustDiffer: 'As famílias devem ser diferentes.',
    },
  },
  en: {
    common: {
      loading: 'Loading...',
      checkingAccess: 'Checking group access...',
      save: 'Save',
      saving: 'Saving...',
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      edit: 'Edit',
      delete: 'Delete',
      remove: 'Remove',
      wait: 'Please wait...',
      copy: 'Copy',
      copied: 'Copied',
      signOut: 'Sign out',
      language: 'Language',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      familyFallback: 'Family',
      adminRole: 'Admin',
      memberRole: 'Member',
      inactive: 'inactive',
      noKids: 'no kids',
      oneKid: '1 child',
      kidsCount: (n) => `${n} children`,
      onePerson: '1 person',
      peopleCount: (n) => `${n} people`,
      oneShare: '1 share',
      sharesCount: (n) => `${n} shares`,
    },
    nav: {
      label: 'Main navigation',
      home: 'Home',
      activity: 'Activity',
      add: 'Add',
      balances: 'Balances',
      profile: 'Profile',
      summary: 'Summary',
      expenses: 'Expenses',
      history: 'History',
      account: 'Account',
      admin: 'Admin',
      footer: 'Family Split · Fair per-person expense splitting in BRL (R$)',
      offlineWarning:
        'You are offline. Balances may not be current and new entries are disabled until you reconnect.',
      back: 'Back',
    },
    categories: {
      alimentacao: 'Food & Groceries',
      hospedagem: 'Lodging',
      transporte: 'Transport',
      lazer: 'Leisure',
      saude: 'Health',
      casa: 'Home',
      outros: 'Other',
      acerto: 'Settlement',
    },
    participation: {
      with_kids: 'Adult + kids',
      adult_only: 'Adult only',
      out: 'Out',
    },
    participationShort: {
      with_kids: '+ Kids',
      adult_only: 'Adult',
      out: 'Out',
    },
    toasts: {
      signedIn: 'Signed in successfully.',
      signedOut: 'You signed out.',
      signOutError: 'Could not sign out.',
      verificationSent: 'Verification email sent.',
      emailVerified: 'Email verified successfully.',
      emailNotVerifiedYet:
        'Your email is not verified yet. Open the link sent to your inbox.',
      statusRefreshError: 'Could not refresh status. Please try again.',
      uidCopied: 'UID copied.',
      copyError: 'Could not copy automatically.',
      expenseUpdated: 'Expense updated.',
      expenseSaved: 'Expense saved.',
      expenseDeleted: 'Expense deleted.',
      settlementDeleted: 'Settlement deleted.',
      settlementSaved: 'Payment recorded.',
      invalidAmount: 'Enter a valid amount in BRL.',
      passwordUpdated: 'Password updated successfully.',
      emailUnavailable: 'Email not available for this account.',
      familyUpdated: 'Family updated.',
      familyCreated: 'Family added.',
      familyDeleted: 'Family removed.',
      languageUpdated: 'Language updated.',
      languageSaveError: 'Could not save your language preference.',
    },
    auth: {
      loginSubtitle:
        'Shared expense splitting between families in BRL (R$). Exclusive access for adults registered by the admin.',
      signInTitle: 'Sign in to your account',
      signInHint: 'Open registration is disabled. Ask the group admin for access.',
      emailLabel: 'Email',
      emailPlaceholder: 'adult@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Your password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      signInButton: 'Sign in',
      signingIn: 'Signing in...',
      footerNote: 'Each adult covers their children. Children do not access the app.',
      verifyTitle: 'Verify your email',
      verifyBody: () => ({
        before: 'To protect the group accounts, access is enabled after verifying',
        after: '.',
      }),
      verifyCheck: 'I verified, refresh',
      verifyChecking: 'Checking...',
      verifyResend: 'Resend verification email',
      verifySending: 'Sending...',
      noAccessTitle: 'Waiting to be linked to your family',
      noAccessBody:
        'Your account is authenticated, but it has not been linked to a family by the admin yet. Send the code below so they can grant access.',
      yourUid: 'Your UID code',
      retryAccess: 'Check again',
      errors: {
        invalidCredential: 'Incorrect email or password.',
        invalidEmail: 'Enter a valid email address.',
        tooManyRequests: 'Too many attempts. Please wait a moment and try again.',
        userDisabled: 'This account has been disabled by the administrator.',
        networkFailed: 'No internet connection. Check your network and try again.',
        operationNotAllowed:
          'Email/password sign-in is not enabled in Firebase Console (Authentication → Sign-in method → Email/Password).',
        requiresRecentLogin: 'For security, enter your current password to complete this change.',
        weakPassword: 'Choose a stronger password (at least 6 characters).',
        genericAuth: 'Authentication failed. Please try again.',
        quotaExceeded:
          'Firestore free daily quota exceeded. Quota resets at midnight (Pacific Time).',
        permissionDenied:
          'Missing permission for this action. Make sure your email is verified and your account is registered in the group.',
        offline: 'Unable to reach the database. Please try again shortly.',
        genericSave: 'Could not save data. Please try again.',
      },
    },
    summary: {
      ariaLabel: 'Family summary',
      onePersonDetail: '1 person (1 adult)',
      familyPeopleDetail: (people, kids) =>
        `${people} people (1 adult + ${kids} ${kids === 1 ? 'child' : 'children'})`,
      toReceive: 'You are owed',
      youOwe: 'You owe the group',
      allSettled: 'All settled',
      paidInExpenses: 'Paid in expenses',
      yourShare: 'Your share',
      groupSummary: 'Group summary',
      adminHint:
        'Add families in the section below and link your UID to your family to see your personal balance here.',
      unlinkedHint: 'Your account is not linked to an active family yet.',
      activeFamiliesInline: (count) =>
        `${count} ${count === 1 ? 'active family' : 'active families'}`,
      totalSpent: 'Total spent',
      expensesCount: 'Expenses logged',
      activeFamilies: 'Active families',
      peopleInGroup: 'People in group',
      yourPendingTitle: 'Your pending payments',
      youPayTo: (receiver) => `You pay ${receiver}`,
      owesYou: (payer) => `${payer} pays you`,
      recentExpenses: 'Recent expenses',
      viewAll: 'View all',
      noExpensesYet: 'No expenses logged yet.',
      addFirstExpense: 'Add expense',
      showMonthlyChart: 'Show monthly spending chart',
      hideMonthlyChart: 'Hide monthly chart',
      groupOverviewLine: (families, people) =>
        `${families} ${families === 1 ? 'family' : 'families'} · ${people} ${people === 1 ? 'person' : 'people'}`,
    },
    expenseForm: {
      emptyTitle: 'Add expense',
      emptyBody:
        'Add at least one active family in the admin section to start logging expenses.',
      createTitle: 'Add expense',
      editTitle: 'Edit expense',
      subtitle: 'Split per person (each child counts the same as an adult).',
      descriptionLabel: 'Description',
      descriptionPlaceholder: 'e.g., Trip groceries, Pizza, House rental',
      amountLabel: 'Amount (R$)',
      dateLabel: 'Date',
      categoryLabel: 'Category',
      categoryAria: 'Expense category',
      payerLabel: 'Paid by',
      payerPlaceholder: 'Select family',
      payerAria: 'Family that paid',
      splitTitle: 'Who is included in the split',
      totalPeople: (n) => `${n} ${n === 1 ? 'person total' : 'people total'}`,
      perPerson: (formatted) => `${formatted} per person`,
      allWithKids: 'All + kids',
      adultsOnly: 'Adults only',
      customSelection: 'Custom',
      splitPreviewTitle: 'Split preview',
      participationAria: (name) => `Participation for ${name}`,
      selectAtLeastOne: 'Select at least one family to split the expense.',
      excludedSettledNote: (names) => `Excluded from new expenses (already settled): ${names}.`,
      includeSettled: 'Include',
      hideSettled: 'Hide',
      settledUserTitle: 'All settled',
      settledUserBody:
        'Your family has already paid its bills and is no longer adding new expenses. You can still view history, balances, and your profile.',
      notesLabel: 'Notes (optional)',
      notesPlaceholder: 'e.g., Receipt in chat, includes drinks',
      cancelEdit: 'Cancel edit',
      saveExpense: 'Save expense',
      saveChanges: 'Save changes',
    },
    balances: {
      title: 'Everyone’s balances',
      subtitle: 'Positive values are owed money; negative values owe money.',
      emptyFamilies: 'No families registered yet.',
      yourFamilyBadge: 'your family',
      receive: 'To receive',
      pay: 'To pay',
      settled: 'Settled',
      pendingTitle: 'Pending settlements',
      pendingSubtitle: 'Suggested minimum number of transfers to clear balances.',
      yourPaymentsTitle: 'Your payments',
      otherPaymentsTitle: 'Other group payments',
      nonePending: 'No pending payments. All balances are settled.',
      registerPayment: 'Record payment',
      dialogTitle: 'Record payment',
      dialogDescription: (from, to) => `Confirm transfer from ${from} to ${to}.`,
      confirmWarning:
        'Check the amount and date before confirming. This entry immediately updates the group balances.',
      confirmPayment: 'Confirm payment',
      amountPaidLabel: 'Amount paid (R$)',
      paymentDateLabel: 'Payment date',
      notesLabel: 'Receipt / note (optional)',
      notesPlaceholder: 'e.g., Pix transfer sent',
    },
    chart: {
      title: 'Monthly spending',
      subtitle: 'Monthly shared expense tracking (settlements are excluded from the total).',
      groupTotal: 'Group total',
      yourFamily: 'Your family',
      empty: 'Add your first expense to see the monthly spending chart.',
    },
    bills: {
      title: 'Bills & history',
      countSubtitle: (count) =>
        `${count} ${count === 1 ? 'entry found' : 'entries found'}. Tap an item to view details, edit, or delete.`,
      filterGroupAria: 'Filter entry type',
      filterAll: 'All',
      filterExpenses: 'Expenses',
      filterSettlements: 'Settlements',
      searchPlaceholder: 'Search by description, family, or category...',
      searchAria: 'Search bills',
      monthFilterAria: 'Filter by month',
      allMonths: 'All months',
      emptyNone: 'No bills logged yet. Use the form above to add the first expense.',
      emptyFiltered: 'No entries match the selected filters.',
      settlementLine: (payer, receiver) => `${payer} paid ${receiver}`,
      paidByLine: (payer) => `Paid by ${payer}`,
      splitHeader: (shares) =>
        `Split by family (${shares} ${shares === 1 ? 'person' : 'people'})`,
      settlementDetail: (payer, receiver) =>
        `Settlement payment recorded between ${payer} and ${receiver}.`,
      notesPrefix: 'Note:',
      deleteSettlementTitle: 'Delete settlement?',
      deleteExpenseTitle: 'Delete expense?',
      deleteDescription: (title, amount) =>
        `Are you sure you want to delete "${title}" (${amount})? Balances will be recalculated immediately.`,
      confirmDelete: 'Yes, delete',
      readOnlyHint: 'Only the person who added this entry or an admin can edit or delete it.',
    },
    account: {
      languageTitle: 'Language',
      languageSubtitle: 'Preference saved in your user data',
      languageDescription:
        'Choose your preferred app language. This preference is saved to your account.',
      languageLabel: 'Account language',
      languageHint: 'Available in Portuguese, English, and German.',
      passwordTitle: 'Change password',
      passwordSubtitle: (email) => `Signed in as: ${email}`,
      currentPassword: 'Current password',
      newPassword: 'New password',
      confirmPassword: 'Confirm new password',
      updatePassword: 'Update password',
      updatingPassword: 'Updating...',
      adminTitle: 'Family management',
      adminSubtitle: 'Admin only · Manage adults, children, languages, and access',
      adminHelper: {
        before:
          'Because open registration is disabled, create the adult login (email and password) in Firebase Console → Authentication → Users and paste their ',
        after:
          ' below to link them to a family. Emails are not visible to other families.',
      },
      familyNameLabel: 'Family name',
      familyNamePlaceholder: 'e.g., Smith Family',
      adultNameLabel: 'Responsible adult',
      adultNamePlaceholder: 'e.g., Anna Smith',
      kidsCountLabel: 'Number of children',
      ownerUidLabel: 'Adult UID (optional)',
      useMyUid: 'Use my UID',
      ownerUidPlaceholder: 'Paste Firebase Auth UID',
      roleLabel: 'Role',
      roleAria: 'Family role',
      memberLanguageLabel: 'Member language',
      memberLanguageAria: 'Family member language',
      activeCheckbox: 'Active family in group',
      createFamily: 'Add family',
      saveFamily: 'Save family',
      registeredFamilies: (count) => `Registered families (${count})`,
      uidLinked: 'UID linked',
      uidNotLinked: 'No UID linked',
      deleteFamilyTitle: 'Remove family?',
      deleteFamilyDescription: (name) =>
        `Are you sure you want to remove "${name}"? To preserve history, prefer deactivating it instead by editing the family.`,
      confirmRemove: 'Yes, remove',
      appearanceTitle: 'Appearance',
      appearanceHint: 'Switch between light and dark theme.',
      installAppTitle: 'Add to Home Screen',
      installAppSubtitle: 'Use Family Split like an app on iPhone.',
      installAppButton: 'How to install',
      iosInstallTitle: 'Install on iPhone',
      iosInstallIntro: 'In Safari, add Family Split to your Home Screen in two steps:',
      iosInstallStep1: 'Tap the Share button in the Safari toolbar.',
      iosInstallStep2: 'Scroll down and tap "Add to Home Screen".',
      iosInstallNote: 'After that, it launches full screen like a native app.',
      gotIt: 'Got it',
    },
    errorBoundary: {
      title: 'Something went wrong',
      fallback: 'An unexpected error occurred while loading the page.',
      reload: 'Reload page',
    },
    validation: {
      emailRequired: 'Enter your email.',
      emailInvalid: 'Enter a valid email address.',
      emailTooLong: 'Email is too long.',
      passwordMin: 'Password must be at least 6 characters.',
      currentPasswordRequired: 'Enter your current password.',
      newPasswordMin: 'New password must be at least 6 characters.',
      passwordTooLong: 'Password is too long.',
      confirmPasswordRequired: 'Confirm the new password.',
      passwordsMismatch: 'Passwords do not match.',
      passwordSameAsCurrent: 'New password must differ from current password.',
      minChars: (n) => `Minimum ${n} characters.`,
      maxChars: (n) => `Maximum ${n} characters.`,
      validNumber: 'Enter a valid number.',
      integerNumber: 'Use a whole number.',
      nonNegative: 'Cannot be negative.',
      maxKids: (n) => `Maximum ${n} children.`,
      uidTooLong: 'UID is too long.',
      uidPattern: 'UID must only contain letters, numbers, _ or -.',
      titleRequired: 'Describe the expense (minimum 2 characters).',
      amountRequired: 'Enter the amount in BRL.',
      amountRange: 'Enter a valid amount between R$ 0.01 and R$ 1,000,000.00.',
      payerRequired: 'Select which family paid.',
      dateInvalid: 'Choose a valid date.',
      fromFamilyRequired: 'Select who paid.',
      toFamilyRequired: 'Select who received.',
      familiesMustDiffer: 'Families must be different.',
    },
  },
  de: {
    common: {
      loading: 'Wird geladen...',
      checkingAccess: 'Gruppenzugriff wird geprüft...',
      save: 'Speichern',
      saving: 'Wird gespeichert...',
      cancel: 'Abbrechen',
      confirm: 'Bestätigen',
      close: 'Schließen',
      edit: 'Bearbeiten',
      delete: 'Löschen',
      remove: 'Entfernen',
      wait: 'Bitte warten...',
      copy: 'Kopieren',
      copied: 'Kopiert',
      signOut: 'Abmelden',
      language: 'Sprache',
      lightMode: 'Heller Modus',
      darkMode: 'Dunkler Modus',
      switchToLight: 'Zum hellen Modus wechseln',
      switchToDark: 'Zum dunklen Modus wechseln',
      familyFallback: 'Familie',
      adminRole: 'Admin',
      memberRole: 'Mitglied',
      inactive: 'inaktiv',
      noKids: 'keine Kinder',
      oneKid: '1 Kind',
      kidsCount: (n) => `${n} Kinder`,
      onePerson: '1 Person',
      peopleCount: (n) => `${n} Personen`,
      oneShare: '1 Anteil',
      sharesCount: (n) => `${n} Anteile`,
    },
    nav: {
      label: 'Hauptnavigation',
      home: 'Start',
      activity: 'Verlauf',
      add: 'Neu',
      balances: 'Salden',
      profile: 'Profil',
      summary: 'Übersicht',
      expenses: 'Ausgaben',
      history: 'Verlauf',
      account: 'Konto',
      admin: 'Admin',
      footer: 'Family Split · Faire Kostenaufteilung pro Person in BRL (R$)',
      offlineWarning:
        'Keine Verbindung. Salden können veraltet sein und neue Einträge sind offline deaktiviert.',
      back: 'Zurück',
    },
    categories: {
      alimentacao: 'Essen & Einkauf',
      hospedagem: 'Unterkunft',
      transporte: 'Transport',
      lazer: 'Freizeit',
      saude: 'Gesundheit',
      casa: 'Haushalt',
      outros: 'Sonstiges',
      acerto: 'Ausgleich',
    },
    participation: {
      with_kids: 'Erwachsener + Kinder',
      adult_only: 'Nur Erwachsener',
      out: 'Nicht dabei',
    },
    participationShort: {
      with_kids: '+ Kinder',
      adult_only: 'Nur Erw.',
      out: 'Raus',
    },
    toasts: {
      signedIn: 'Erfolgreich angemeldet.',
      signedOut: 'Du wurdest abgemeldet.',
      signOutError: 'Abmeldung fehlgeschlagen.',
      verificationSent: 'Bestätigungs-E-Mail gesendet.',
      emailVerified: 'E-Mail erfolgreich bestätigt.',
      emailNotVerifiedYet:
        'Deine E-Mail ist noch nicht bestätigt. Öffne den Link in deinem Posteingang.',
      statusRefreshError: 'Status konnte nicht aktualisiert werden. Bitte erneut versuchen.',
      uidCopied: 'UID kopiert.',
      copyError: 'Konnte nicht automatisch kopiert werden.',
      expenseUpdated: 'Ausgabe aktualisiert.',
      expenseSaved: 'Ausgabe gespeichert.',
      expenseDeleted: 'Ausgabe gelöscht.',
      settlementDeleted: 'Ausgleich gelöscht.',
      settlementSaved: 'Zahlung erfasst.',
      invalidAmount: 'Gib einen gültigen Betrag in BRL ein.',
      passwordUpdated: 'Passwort erfolgreich geändert.',
      emailUnavailable: 'Keine E-Mail für dieses Konto verfügbar.',
      familyUpdated: 'Familie aktualisiert.',
      familyCreated: 'Familie hinzugefügt.',
      familyDeleted: 'Familie entfernt.',
      languageUpdated: 'Sprache aktualisiert.',
      languageSaveError: 'Spracheinstellung konnte nicht gespeichert werden.',
    },
    auth: {
      loginSubtitle:
        'Kostenaufteilung zwischen Familien in BRL (R$). Zugang nur für vom Admin angelegte Erwachsene.',
      signInTitle: 'Bei deinem Konto anmelden',
      signInHint: 'Keine offene Registrierung. Bitte frage den Gruppen-Admin nach Zugang.',
      emailLabel: 'E-Mail',
      emailPlaceholder: 'erwachsener@beispiel.de',
      passwordLabel: 'Passwort',
      passwordPlaceholder: 'Dein Passwort',
      showPassword: 'Passwort anzeigen',
      hidePassword: 'Passwort verbergen',
      signInButton: 'Anmelden',
      signingIn: 'Wird angemeldet...',
      footerNote: 'Jeder Erwachsene trägt die Kosten für seine Kinder. Kinder haben keinen Zugang.',
      verifyTitle: 'E-Mail bestätigen',
      verifyBody: () => ({
        before: 'Zum Schutz der Gruppenkonten wird der Zugang nach Bestätigung der Adresse',
        after: ' freigegeben.',
      }),
      verifyCheck: 'Bestätigt, aktualisieren',
      verifyChecking: 'Wird geprüft...',
      verifyResend: 'Bestätigungs-E-Mail erneut senden',
      verifySending: 'Wird gesendet...',
      noAccessTitle: 'Warten auf Verknüpfung mit deiner Familie',
      noAccessBody:
        'Dein Konto ist angemeldet, aber noch keiner Familie durch den Admin zugeordnet. Sende den Code unten, damit der Zugriff freigegeben wird.',
      yourUid: 'Dein UID-Code',
      retryAccess: 'Erneut prüfen',
      errors: {
        invalidCredential: 'E-Mail oder Passwort ist falsch.',
        invalidEmail: 'Bitte gib eine gültige E-Mail-Adresse ein.',
        tooManyRequests: 'Zu viele Versuche. Bitte warte kurz und versuche es erneut.',
        userDisabled: 'Dieses Konto wurde vom Administrator deaktiviert.',
        networkFailed: 'Keine Internetverbindung. Prüfe dein Netzwerk und versuche es erneut.',
        operationNotAllowed:
          'E-Mail/Passwort-Anmeldung ist in der Firebase Console noch nicht aktiviert (Authentication → Sign-in method → E-Mail/Passwort).',
        requiresRecentLogin:
          'Aus Sicherheitsgründen gib bitte dein aktuelles Passwort ein, um fortzufahren.',
        weakPassword: 'Wähle ein stärkeres Passwort (mindestens 6 Zeichen).',
        genericAuth: 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.',
        quotaExceeded:
          'Tägliches kostenloses Firestore-Kontingent erreicht. Rücksetzung um Mitternacht (Pacific Time).',
        permissionDenied:
          'Keine Berechtigung für diese Aktion. Prüfe, ob deine E-Mail bestätigt und dein Konto in der Gruppe eingetragen ist.',
        offline: 'Keine Verbindung zur Datenbank. Bitte versuche es gleich erneut.',
        genericSave: 'Daten konnten nicht gespeichert werden. Bitte versuche es erneut.',
      },
    },
    summary: {
      ariaLabel: 'Familienübersicht',
      onePersonDetail: '1 Person (1 Erwachsener)',
      familyPeopleDetail: (people, kids) =>
        `${people} Personen (1 Erwachsener + ${kids} ${kids === 1 ? 'Kind' : 'Kinder'})`,
      toReceive: 'Du bekommst zurück',
      youOwe: 'Du schuldest der Gruppe',
      allSettled: 'Alles ausgeglichen',
      paidInExpenses: 'Bezahlte Ausgaben',
      yourShare: 'Dein Anteil',
      groupSummary: 'Gruppenübersicht',
      adminHint:
        'Lege unten die Familien an und verknüpfe deine UID mit deiner Familie, um deinen persönlichen Saldo hier zu sehen.',
      unlinkedHint: 'Dein Konto ist noch keiner aktiven Familie zugeordnet.',
      activeFamiliesInline: (count) =>
        `${count} ${count === 1 ? 'aktive Familie' : 'aktive Familien'}`,
      totalSpent: 'Gesamtausgaben',
      expensesCount: 'Erfasste Ausgaben',
      activeFamilies: 'Aktive Familien',
      peopleInGroup: 'Personen in der Gruppe',
      yourPendingTitle: 'Deine offenen Zahlungen',
      youPayTo: (receiver) => `Du zahlst an ${receiver}`,
      owesYou: (payer) => `${payer} zahlt an dich`,
      recentExpenses: 'Letzte Ausgaben',
      viewAll: 'Alle ansehen',
      noExpensesYet: 'Noch keine Ausgaben erfasst.',
      addFirstExpense: 'Ausgabe erfassen',
      showMonthlyChart: 'Monatsdiagramm anzeigen',
      hideMonthlyChart: 'Monatsdiagramm ausblenden',
      groupOverviewLine: (families, people) =>
        `${families} ${families === 1 ? 'Familie' : 'Familien'} · ${people} ${people === 1 ? 'Person' : 'Personen'}`,
    },
    expenseForm: {
      emptyTitle: 'Ausgabe erfassen',
      emptyBody:
        'Lege im Admin-Bereich mindestens eine aktive Familie an, um Ausgaben zu erfassen.',
      createTitle: 'Ausgabe erfassen',
      editTitle: 'Ausgabe bearbeiten',
      subtitle: 'Aufteilung pro Person (jedes Kind zählt gleich wie ein Erwachsener).',
      descriptionLabel: 'Beschreibung',
      descriptionPlaceholder: 'z. B. Wocheneinkauf, Pizza, Ferienhaus',
      amountLabel: 'Betrag (R$)',
      dateLabel: 'Datum',
      categoryLabel: 'Kategorie',
      categoryAria: 'Ausgabenkategorie',
      payerLabel: 'Bezahlt von',
      payerPlaceholder: 'Familie auswählen',
      payerAria: 'Familie, die bezahlt hat',
      splitTitle: 'Wer teilt mit',
      totalPeople: (n) => `${n} ${n === 1 ? 'Person insgesamt' : 'Personen insgesamt'}`,
      perPerson: (formatted) => `${formatted} pro Person`,
      allWithKids: 'Alle + Kinder',
      adultsOnly: 'Nur Erwachsene',
      customSelection: 'Individuell',
      splitPreviewTitle: 'Aufteilungsvorschau',
      participationAria: (name) => `Teilnahme von ${name}`,
      selectAtLeastOne: 'Wähle mindestens eine Familie für die Aufteilung aus.',
      excludedSettledNote: (names) => `Von neuen Ausgaben ausgenommen (bereits bezahlt): ${names}.`,
      includeSettled: 'Einbeziehen',
      hideSettled: 'Ausblenden',
      settledUserTitle: 'Alles bezahlt',
      settledUserBody:
        'Deine Familie hat ihre Rechnungen bereits beglichen und erfasst keine neuen Ausgaben mehr. Verlauf, Salden und Profil bleiben verfügbar.',
      notesLabel: 'Notizen (optional)',
      notesPlaceholder: 'z. B. Beleg im Chat, inkl. Getränke',
      cancelEdit: 'Bearbeitung abbrechen',
      saveExpense: 'Ausgabe speichern',
      saveChanges: 'Änderungen speichern',
    },
    balances: {
      title: 'Salden aller Familien',
      subtitle: 'Positive Beträge bedeuten Guthaben; negative Beträge bedeuten offene Schulden.',
      emptyFamilies: 'Noch keine Familien angelegt.',
      yourFamilyBadge: 'deine Familie',
      receive: 'Guthaben',
      pay: 'Offen',
      settled: 'Ausgeglichen',
      pendingTitle: 'Offene Zahlungen',
      pendingSubtitle: 'Vorschlag mit den wenigsten Überweisungen zum Ausgleich.',
      yourPaymentsTitle: 'Deine Zahlungen',
      otherPaymentsTitle: 'Weitere Zahlungen',
      nonePending: 'Keine offenen Zahlungen. Alle Salden sind ausgeglichen.',
      registerPayment: 'Zahlung erfassen',
      dialogTitle: 'Zahlung erfassen',
      dialogDescription: (from, to) => `Überweisung von ${from} an ${to} bestätigen.`,
      confirmWarning:
        'Prüfe Betrag und Datum vor dem Bestätigen. Dieser Eintrag aktualisiert die Salden sofort.',
      confirmPayment: 'Zahlung bestätigen',
      amountPaidLabel: 'Gezahlter Betrag (R$)',
      paymentDateLabel: 'Zahlungsdatum',
      notesLabel: 'Beleg / Notiz (optional)',
      notesPlaceholder: 'z. B. Pix überwiesen',
    },
    chart: {
      title: 'Ausgaben pro Monat',
      subtitle: 'Monatliche Übersicht der geteilten Ausgaben (Ausgleiche zählen nicht mit).',
      groupTotal: 'Gruppensumme',
      yourFamily: 'Deine Familie',
      empty: 'Erfasse deine erste Ausgabe, um das Monatsdiagramm zu sehen.',
    },
    bills: {
      title: 'Ausgaben & Verlauf',
      countSubtitle: (count) =>
        `${count} ${count === 1 ? 'Eintrag gefunden' : 'Einträge gefunden'}. Tippe auf einen Eintrag für Details, Bearbeiten oder Löschen.`,
      filterGroupAria: 'Eintragstyp filtern',
      filterAll: 'Alle',
      filterExpenses: 'Ausgaben',
      filterSettlements: 'Ausgleiche',
      searchPlaceholder: 'Nach Beschreibung, Familie oder Kategorie suchen...',
      searchAria: 'Einträge durchsuchen',
      monthFilterAria: 'Nach Monat filtern',
      allMonths: 'Alle Monate',
      emptyNone: 'Noch keine Einträge vorhanden. Nutze das Formular oben für die erste Ausgabe.',
      emptyFiltered: 'Keine Einträge für die gewählten Filter gefunden.',
      settlementLine: (payer, receiver) => `${payer} zahlte an ${receiver}`,
      paidByLine: (payer) => `Bezahlt von ${payer}`,
      splitHeader: (shares) =>
        `Aufteilung pro Familie (${shares} ${shares === 1 ? 'Person' : 'Personen'})`,
      settlementDetail: (payer, receiver) =>
        `Ausgleichszahlung erfasst zwischen ${payer} und ${receiver}.`,
      notesPrefix: 'Notiz:',
      deleteSettlementTitle: 'Ausgleich löschen?',
      deleteExpenseTitle: 'Ausgabe löschen?',
      deleteDescription: (title, amount) =>
        `Möchtest du "${title}" (${amount}) wirklich löschen? Die Salden werden sofort neu berechnet.`,
      confirmDelete: 'Ja, löschen',
      readOnlyHint: 'Nur der Ersteller oder ein Admin kann diesen Eintrag bearbeiten oder löschen.',
    },
    account: {
      languageTitle: 'Sprache',
      languageSubtitle: 'In deinen Benutzerdaten gespeichert',
      languageDescription:
        'Wähle deine bevorzugte Sprache für die App. Diese Einstellung wird in deinem Konto gespeichert.',
      languageLabel: 'Kontosprache',
      languageHint: 'Verfügbar auf Portugiesisch, Englisch und Deutsch.',
      passwordTitle: 'Passwort ändern',
      passwordSubtitle: (email) => `Angemeldet als: ${email}`,
      currentPassword: 'Aktuelles Passwort',
      newPassword: 'Neues Passwort',
      confirmPassword: 'Neues Passwort bestätigen',
      updatePassword: 'Passwort aktualisieren',
      updatingPassword: 'Wird aktualisiert...',
      adminTitle: 'Familienverwaltung',
      adminSubtitle: 'Nur für Admins · Erwachsene, Kinder, Sprachen und Zugriffe verwalten',
      adminHelper: {
        before:
          'Da es keine offene Registrierung gibt, erstelle den Zugang (E-Mail und Passwort) in der Firebase Console → Authentication → Users und füge die ',
        after:
          ' unten ein, um sie mit der Familie zu verknüpfen. E-Mails sind für andere Familien nicht sichtbar.',
      },
      familyNameLabel: 'Familienname',
      familyNamePlaceholder: 'z. B. Familie Müller',
      adultNameLabel: 'Verantwortlicher Erwachsener',
      adultNamePlaceholder: 'z. B. Anna Müller',
      kidsCountLabel: 'Anzahl Kinder',
      ownerUidLabel: 'UID des Erwachsenen (optional)',
      useMyUid: 'Meine UID nutzen',
      ownerUidPlaceholder: 'Firebase Auth UID einfügen',
      roleLabel: 'Rolle',
      roleAria: 'Rolle der Familie',
      memberLanguageLabel: 'Sprache des Mitglieds',
      memberLanguageAria: 'Sprache des Familienmitglieds',
      activeCheckbox: 'Aktive Familie in der Gruppe',
      createFamily: 'Familie hinzufügen',
      saveFamily: 'Familie speichern',
      registeredFamilies: (count) => `Registrierte Familien (${count})`,
      uidLinked: 'UID verknüpft',
      uidNotLinked: 'Keine UID verknüpft',
      deleteFamilyTitle: 'Familie entfernen?',
      deleteFamilyDescription: (name) =>
        `Möchtest du "${name}" wirklich entfernen? Um den Verlauf zu erhalten, deaktiviere sie besser durch Bearbeiten.`,
      confirmRemove: 'Ja, entfernen',
      appearanceTitle: 'Darstellung',
      appearanceHint: 'Zwischen hellem und dunklem Design wechseln.',
      installAppTitle: 'Zum Home-Bildschirm',
      installAppSubtitle: 'Family Split wie eine App auf dem iPhone nutzen.',
      installAppButton: 'So geht’s',
      iosInstallTitle: 'Auf dem iPhone installieren',
      iosInstallIntro: 'In Safari fügst du Family Split in zwei Schritten zum Home-Bildschirm hinzu:',
      iosInstallStep1: 'Tippe in der Safari-Leiste auf das Teilen-Symbol.',
      iosInstallStep2: 'Scrolle nach unten und tippe auf „Zum Home-Bildschirm“.',
      iosInstallNote: 'Danach startet die App im Vollbildmodus wie eine native App.',
      gotIt: 'Verstanden',
    },
    errorBoundary: {
      title: 'Etwas ist schiefgelaufen',
      fallback: 'Beim Laden der Seite ist ein unerwarteter Fehler aufgetreten.',
      reload: 'Seite neu laden',
    },
    validation: {
      emailRequired: 'Gib deine E-Mail ein.',
      emailInvalid: 'Gib eine gültige E-Mail-Adresse ein.',
      emailTooLong: 'E-Mail ist zu lang.',
      passwordMin: 'Das Passwort muss mindestens 6 Zeichen haben.',
      currentPasswordRequired: 'Gib dein aktuelles Passwort ein.',
      newPasswordMin: 'Das neue Passwort muss mindestens 6 Zeichen haben.',
      passwordTooLong: 'Passwort ist zu lang.',
      confirmPasswordRequired: 'Bestätige das neue Passwort.',
      passwordsMismatch: 'Passwörter stimmen nicht überein.',
      passwordSameAsCurrent: 'Das neue Passwort muss sich vom aktuellen unterscheiden.',
      minChars: (n) => `Mindestens ${n} Zeichen.`,
      maxChars: (n) => `Maximal ${n} Zeichen.`,
      validNumber: 'Gib eine gültige Zahl ein.',
      integerNumber: 'Verwende eine ganze Zahl.',
      nonNegative: 'Darf nicht negativ sein.',
      maxKids: (n) => `Maximal ${n} Kinder.`,
      uidTooLong: 'UID ist zu lang.',
      uidPattern: 'UID darf nur Buchstaben, Zahlen, _ oder - enthalten.',
      titleRequired: 'Beschreibe die Ausgabe (mindestens 2 Zeichen).',
      amountRequired: 'Gib den Betrag in BRL ein.',
      amountRange: 'Gib einen gültigen Betrag zwischen R$ 0,01 und R$ 1.000.000,00 ein.',
      payerRequired: 'Wähle die zahlende Familie aus.',
      dateInvalid: 'Wähle ein gültiges Datum aus.',
      fromFamilyRequired: 'Wähle aus, wer gezahlt hat.',
      toFamilyRequired: 'Wähle aus, wer erhalten hat.',
      familiesMustDiffer: 'Die Familien müssen unterschiedlich sein.',
    },
  },
};

const LOCALE_MAP: Record<LanguageCode, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  de: 'de-DE',
};

export function formatCurrencyLocalized(cents: number, language: LanguageCode): string {
  const value = cents / 100;
  const isNegative = value < 0;
  const abs = Math.abs(value);
  const num = new Intl.NumberFormat(LOCALE_MAP[language], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  // Keep BRL symbol (R$) explicit and consistent across PT-BR, EN, and DE.
  return `${isNegative ? '-' : ''}R$ ${num}`;
}

export function formatNumberLocalized(value: number, language: LanguageCode): string {
  return new Intl.NumberFormat(LOCALE_MAP[language]).format(value);
}

export function formatDateLocalized(isoDate: string, language: LanguageCode): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  if (language === 'de') return `${day}.${month}.${year}`;
  if (language === 'en') return `${month}/${day}/${year}`;
  return `${day}/${month}/${year}`;
}

export function formatMonthLocalized(monthKey: string, language: LanguageCode): string {
  const [year, month] = monthKey.split('-');
  const idx = Number.parseInt(month, 10) - 1;
  if (!year || idx < 0 || idx > 11) return monthKey;
  return `${MONTH_NAMES[language][idx]}/${year.slice(-2)}`;
}

interface I18nContextValue {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: Translations;
  formatDate: (isoDate: string) => string;
  formatMonth: (monthKey: string) => string;
  formatCurrency: (cents: number) => string;
  formatNumber: (value: number) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'pt',
  setLanguage: () => {},
  t: TRANSLATIONS.pt,
  formatDate: (iso) => formatDateLocalized(iso, 'pt'),
  formatMonth: (key) => formatMonthLocalized(key, 'pt'),
  formatCurrency: (cents) => formatCurrencyLocalized(cents, 'pt'),
  formatNumber: (value) => formatNumberLocalized(value, 'pt'),
});

export function I18nProvider({
  language,
  setLanguage,
  children,
}: {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  children: ReactNode;
}) {
  const value: I18nContextValue = {
    language,
    setLanguage,
    t: TRANSLATIONS[language],
    formatDate: (iso) => formatDateLocalized(iso, language),
    formatMonth: (key) => formatMonthLocalized(key, language),
    formatCurrency: (cents) => formatCurrencyLocalized(cents, language),
    formatNumber: (value) => formatNumberLocalized(value, language),
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
