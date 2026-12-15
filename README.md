# Vortex v2

Versão conectada do app **Vortex** (Live in Motion). Esta é uma cópia do protótipo original, agora com
login real e dados salvos na API (`vortex-api`).

## O que funciona

- **Conta:** cadastro e login (JWT). O token fica no navegador até você sair.
- **Home:** treino de hoje (com execução guiada e botão de concluir), suplementos de hoje com lembrete e
  confirmação de tomada, e rolê da semana.
- **Treino:** plano semanal, troca do treino de cada dia e guia de execução de cada exercício.
- **Comunidade:** grupos (entrar e sair), publicações, seguir outros usuários e níveis por número de seguidores.
- **Perfil:** seguidores, seguindo e publicações, peso e sair da conta.

## Diferenças em relação ao protótipo original

- A aba **Serviços** foi retirada por enquanto.
- O **Vortex Score** (número fixo) saiu da Home.
- As telas de carregamento e de escolha de plano (Free/Estelar) foram retiradas, porque ainda não há pagamento.
- A galeria e os dados fixos do perfil foram substituídos pelos dados reais do usuário.
- Os botões de login com Google e Apple foram retirados, porque não funcionavam.

## Como rodar

```bash
npm install
npm run dev
```

Por padrão o app usa a API publicada no Render. Para usar outra API (por exemplo uma local), crie um arquivo
`.env.local` com:

```
VITE_API_URL=http://127.0.0.1:8000
```

## Publicação

Projeto Vite + React. Na Vercel: framework **Vite**, comando `npm run build`, saída `dist`.
Depois de publicar, adicione a URL do app na variável `CORS_ORIGINS` da API (no Render), separada por vírgula
das já existentes. Sem isso o navegador bloqueia as chamadas.

## Observações

- A API roda em plano gratuito: na primeira abertura depois de um tempo parada ela pode levar até 1 minuto.
- É um protótipo em teste. Não há recuperação de senha, e os dados de treino e suplementos ficam guardados no
  servidor do Vortex.
