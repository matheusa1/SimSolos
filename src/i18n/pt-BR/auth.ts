export const auth = {
  errors: {
    required: "Campo obrigatório",
    invalidEmail: "Informe um e-mail válido",
    invalidName: "Informe um nome válido",
    nameTooLong: "O nome deve ter no máximo {max} caracteres",
    passwordTooShort: "A senha deve ter ao menos {min} caracteres",
    passwordTooLong: "A senha deve ter no máximo {max} caracteres",
  },
  signUp: {
    checkEmail: "Enviamos um link de confirmação para {email}. Confirme seu e-mail antes de entrar.",
  },
  signIn: {
    invalidCredentials: "E-mail ou senha incorretos.",
    unverified:
      "Sua conta ainda não foi confirmada. Reenviamos o link de confirmação para o seu e-mail; confirme antes de entrar.",
  },
  forgotPassword: {
    requested: "Se houver uma conta com esse e-mail, você receberá um link para redefinir a senha.",
  },
  resendConfirmation: {
    sent: "Se houver uma conta aguardando confirmação com esse e-mail, você receberá um novo link.",
  },
  resetPassword: {
    done: "Senha redefinida. Entre com a nova senha.",
  },
  invalidLink: {
    confirmation: "Este link de confirmação é inválido. Peça um novo envio.",
    confirmationExpired: "Este link de confirmação expirou. Peça um novo envio.",
    passwordReset: "Este link de redefinição é inválido, expirou ou já foi usado. Peça um novo link.",
  },
  failures: {
    unavailable: "As contas estão indisponíveis no momento. Tente novamente em instantes.",
    rateLimited: "Muitas tentativas em pouco tempo. Aguarde um instante e tente novamente.",
    network: "Não foi possível conectar. Verifique sua internet e tente novamente.",
    unknown: "Não foi possível concluir o pedido. Tente novamente.",
  },
} as const;
