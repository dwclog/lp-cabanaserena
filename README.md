# Cabana Serena

Site, calendário de disponibilidade e painel administrativo.
React + Vite no site, Node.js + Express na API e um arquivo JSON local como banco de dados.

| Endereço | O que é |
|---|---|
| `/` | Site (apresentação, galeria, comodidades, área externa, família, tarifário, pacotes, localização, dúvidas) |
| `/disponibilidade` | Calendário público, somente leitura, com solicitação pelo WhatsApp |
| `/admin` | Painel da proprietária, protegido por senha |

---

## 1. Executar no seu computador

Você precisa do **Node.js 22.12 ou mais recente** (versão LTS): <https://nodejs.org>.
Abra o terminal dentro da pasta `cabana-serena`:

```bash
npm install            # instala as dependências (uma vez)
npm run set-password   # cria a senha do painel (uma vez)
npm run dev            # modo de desenvolvimento
```

Abra <http://localhost:5173>. O painel fica em <http://localhost:5173/admin>.
Para encerrar, pressione `Ctrl + C`.

### Versão final (como na hospedagem)

```bash
npm run build          # compila o site (repita após mudar o código)
npm start              # abre em http://localhost:3001
```

Para ver no celular, conecte-o à mesma rede Wi-Fi, use `npm start` e acesse
`http://IP-DO-SEU-COMPUTADOR:3001`. Use apenas em rede de confiança: sem HTTPS, a senha não trafega
criptografada.

---

## 2. Configurar o acesso administrativo

```bash
npm run set-password
```

- Digite a senha duas vezes (mínimo de 10 caracteres; ela não aparece na tela).
- O comando cria o arquivo `.env` com `ADMIN_PASSWORD_HASH` (hash *scrypt*) e `SESSION_SECRET`.
  **A senha em si não é gravada em lugar nenhum.**
- Reinicie o servidor.
- **Esqueceu ou quer trocar a senha?** Rode o comando de novo e reinicie.
- Nunca envie o `.env` para o GitHub nem o compartilhe (ele já está no `.gitignore`).

| Variável | Função | Padrão |
|---|---|---|
| `ADMIN_PASSWORD_HASH` | Hash da senha do painel | obrigatória para entrar |
| `SESSION_SECRET` | Assina o cookie de sessão (32+ caracteres) | obrigatória em produção |
| `PORT` | Porta do servidor | `3001` |
| `HOST` | Interface de rede | `0.0.0.0` |
| `SESSION_HOURS` | Horas sem uso até a sessão expirar | `8` |
| `DATA_DIR` | Pasta do `db.json` e das cópias de segurança | `data` |
| `UPLOADS_DIR` | Pasta das fotos enviadas pelo painel | `data/uploads` |
| `NODE_ENV` | Use `production` na hospedagem | — |
| `TRUST_PROXY` | Número de proxies à frente do app | `0` |
| `COOKIE_SECURE` | `true` força cookie somente em HTTPS | automático |
| `LOGIN_MAX_ATTEMPTS` | Senhas erradas permitidas a cada 15 min | `8` |

### Proteções implementadas

- Senha somente como hash em variável de ambiente.
- Sessão guardada no servidor; cookie `HttpOnly` e `SameSite=Strict`; nova sessão a cada login.
- Todas as rotas `/api/admin/*` exigem sessão e token contra CSRF.
- Limite de tentativas de login.
- As rotas públicas são somente de leitura; visitantes não alteram o calendário.
- Dados enviados são validados; campos desconhecidos são recusados.
- Fotos enviadas são verificadas, reduzidas e convertidas, sem os dados de localização (GPS).
- Cabeçalhos de segurança (Helmet / Content Security Policy).

As sessões ficam na memória: ao reiniciar o servidor, é preciso entrar novamente.

---

## 3. Usar o painel

| Aba | O que fazer |
|---|---|
| **Calendário** | Modo *Dia a dia*: toque nos dias para bloquear ou liberar. Modo *Período*: toque no primeiro e no último dia. Depois, **Salvar alterações**. |
| **Tarifário** | Valores de segunda a quinta, fim de semana, feriados, diárias extras e pagamento. Para dar preço próprio aos feriados, desmarque “Feriados e vésperas usam os mesmos valores”. |
| **Pacotes** | Criar, editar, trocar foto, ativar e desativar. Só os **ativos** aparecem no site. |
| **Comodidades** | Ambientes internos e área externa. |
| **Galeria** | Adicionar, substituir, remover, ordenar e legendar fotos. |
| **Crianças** | Blocos da seção para famílias. |
| **Perguntas** | Perguntas e respostas. |
| **Informações** | WhatsApp, Instagram, endereço, mapa, descrição do espaço, textos e fotos principais. |

Nada muda no site antes de salvar. Cada data bloqueada significa “dia indisponível”: o visitante não
consegue selecioná-la, nem escolher um período que passe por ela.

### Pendências antes de divulgar o site

- [ ] WhatsApp (sem ele, os botões mostram “WhatsApp em breve” e ficam desativados)
- [ ] Instagram
- [ ] Endereço, como chegar, referências e mapa
- [ ] Respostas sobre **check-in/check-out**, **regras** e **cancelamentos**
- [ ] Pacotes
- [ ] Fotografias (a do topo já está incluída)
- [ ] Revisar os textos de apoio (seção 8)

---

## 4. Adicionar as fotografias

Há duas formas. A lista completa, com nomes e proporções, está em **[IMAGENS.md](IMAGENS.md)**.

**A) Pelo painel (recomendado, funciona pelo celular).** Abra a aba, toque em *Adicionar foto* ou
*Substituir foto* e salve. Aceita JPG, PNG e WebP de até 15 MB; a foto é otimizada automaticamente
e guardada em `UPLOADS_DIR`.

**B) Copiando arquivos.** Coloque cada foto em `public/images/...` com o nome exato do `IMAGENS.md`
e recarregue a página. Não é preciso recompilar no computador local. Na hospedagem, é preciso
publicar o projeto novamente, e as fotos devem ser reduzidas antes (veja o `IMAGENS.md`).

Enquanto um arquivo não existir, aparece uma ilustração dos morros com o nome da foto, nunca uma
imagem quebrada. O navegador registra um aviso 404 no console para cada foto ausente; isso é esperado.

---

## 5. Dados e cópias de segurança

- `data/db.json` guarda calendário, tarifário, pacotes, comodidades, crianças, galeria, perguntas,
  contato e textos.
- Só o backend grava no arquivo, **uma alteração por vez** e de forma **atômica** (arquivo
  temporário e troca), para não corromper em caso de queda ou alterações simultâneas.
- Em `data/backups/` ficam as 30 últimas versões (`db-...json`) e um retrato por dia
  (`diario-AAAA-MM-DD.json`) dos últimos 30 dias com alterações.
- Se duas telas editarem a mesma seção, a segunda recebe um aviso em vez de apagar a primeira.
- **Restaurar:** pare o servidor, copie o arquivo desejado de `backups/` por cima de `db.json` e
  inicie novamente.
- As cópias ficam no mesmo disco. **Baixe periodicamente a pasta de dados** (`db.json` e `uploads/`)
  para outro lugar.
- `server/defaults/db.default.json` é o modelo usado somente quando ainda não existe um banco.

---

## 6. Publicar com armazenamento persistente

**Requisitos:** um serviço que rode Node.js continuamente, com **disco que não é apagado** a cada
publicação, com **HTTPS** e **uma única instância** do app.

Não servem: hospedagem apenas estática (GitHub Pages, Netlify estático) e funções *serverless*
(como na Vercel), pois o JSON e as fotos se perderiam. Hospedagem PHP comum só serve se oferecer
aplicações Node.js.

### Opção A: plataforma com volume persistente (Render, Railway, Fly.io e similares)

Confirme no plano escolhido se há disco/volume persistente (costuma ser um recurso pago).

1. Envie o projeto para um repositório **privado** no GitHub (sem `.env`).
2. Crie um serviço Web Node.js:
   - Comando de build: `npm ci --include=dev && npm run build`
   - Comando de início: `npm start`
3. Crie um disco/volume e monte em `/var/data`.
4. Configure as variáveis de ambiente:

   ```
   NODE_ENV=production
   DATA_DIR=/var/data
   UPLOADS_DIR=/var/data/uploads
   TRUST_PROXY=1
   COOKIE_SECURE=true
   ADMIN_PASSWORD_HASH=(copie do comando npm run set-password)
   SESSION_SECRET=(texto aleatório longo)
   ```

   Gerar um segredo: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
5. Mantenha **1 instância**, publique, entre em `/admin` e preencha os dados.

Na primeira execução, o `db.json` é criado no disco a partir do modelo. O que você cadastrou no seu
computador não vai junto: para levar, copie `data/db.json` e `data/uploads/` para o disco (com o app
parado). As publicações seguintes não apagam o disco.

### Opção B: servidor próprio (VPS Linux)

```bash
# no servidor, com Node.js 22 instalado, dentro da pasta do projeto
npm ci
npm run build
npm run set-password

# acrescente ao .env:
#   NODE_ENV=production
#   HOST=127.0.0.1
#   TRUST_PROXY=1
#   COOKIE_SECURE=true
#   DATA_DIR=/var/lib/cabana-serena
#   UPLOADS_DIR=/var/lib/cabana-serena/uploads

sudo mkdir -p /var/lib/cabana-serena && sudo chown $USER /var/lib/cabana-serena
sudo npm install -g pm2
pm2 start server/index.js --name cabana-serena   # sem modo cluster
pm2 save && pm2 startup                          # siga a instrução exibida
```

Coloque um proxy com HTTPS na frente. Com o [Caddy](https://caddyserver.com), o certificado é
automático:

```
seudominio.com.br {
    reverse_proxy 127.0.0.1:3001
}
```

Com Nginx, use `proxy_pass http://127.0.0.1:3001;`, envie `Host`, `X-Forwarded-For` e
`X-Forwarded-Proto`, defina `client_max_body_size 16m;` e gere o certificado com o Certbot.

### Opção C: Docker

```bash
docker build -t cabana-serena .
docker run -d --restart unless-stopped -p 127.0.0.1:3001:3001 \
  -v cabana-dados:/var/data \
  -e ADMIN_PASSWORD_HASH='...' -e SESSION_SECRET='...' \
  -e TRUST_PROXY=1 -e COOKIE_SECURE=true \
  cabana-serena
```

Também precisa de um proxy com HTTPS na frente.

---

## 7. Testes

```bash
npm test
```

Cobre autenticação, CSRF, limite de tentativas, somente leitura para visitantes, bloqueio e
liberação de datas, 40 gravações simultâneas, persistência após reinício, atualização parcial,
conflito entre telas, pacotes, envio de fotos e proteção do banco danificado ou ausente.
Os testes usam uma pasta temporária e não mexem nos seus dados.

---

## 8. Textos e escolhas para revisar

Os valores, comodidades, atrações e condições de pagamento são os informados no pedido.
Estes textos foram **escritos para completar o site** e podem ser ajustados:

- Apresentação no topo, título da seção de apresentação e introdução da seção para famílias
  (aba **Informações**).
- Respostas iniciais sobre tarifário, pagamento, crianças, comodidades e reservas (aba
  **Perguntas**). Ao mudar o pagamento no Tarifário, atualize também as respostas.
- Legendas da galeria (aba **Galeria**).
- Frases curtas dos painéis e sob os títulos das seções, como “conforto e privacidade” e “planeje
  sua estadia” (no código, em `src/components/sections/`).

Check-in/check-out, regras e cancelamentos ficaram **sem resposta** de propósito.

---

## 9. Estrutura

```
cabana-serena/
├── data/db.json            banco de dados local
├── server/
│   ├── index.js, app.js, config.js
│   ├── routes/             public (leitura), auth, admin
│   ├── middleware/         autenticação e CSRF
│   ├── services/           gravação segura, validação, senha, fotos, sessões
│   └── defaults/           modelo inicial do banco
├── shared/dates.js         datas (fuso America/Campo_Grande)
├── src/
│   ├── components/         cabeçalho, calendário, galeria, seções
│   ├── pages/              início, disponibilidade
│   ├── admin/              painel (uma aba por arquivo)
│   ├── styles/             base, site, calendário, vidro (glass), cinema, painel
│   ├── services/api.js     comunicação com o backend
│   └── context/, lib/
├── public/images/          fotografias
├── scripts/set-password.js
├── tests/api.test.js
├── Dockerfile
├── .env.example
├── IMAGENS.md
└── README.md
```

Cores e fontes ficam no início de `src/styles/base.css`.
As fontes (Newsreader e Instrument Sans) são servidas pelo próprio site.

### Ideias para versões futuras

Vários usuários no painel, registro de reservas com nome do hóspede, sincronização com calendários
externos (iCal), prévia de compartilhamento com foto e, se o volume crescer, um banco de dados.
