# Dhiman's: site novo + painel de gestão

## O que está nesta pasta

| Ficheiro | Para que serve |
|---|---|
| `index.html`, `styles.css`, `app.js` | Site público: ementa em tabela de preços (toca-se no preço para juntar ao pedido), estado "aberto/fechado" em tempo real, pedido pelo WhatsApp (sem UberEats) |
| `editor.js`, `editor.css` | Modo edição: o próprio site com tudo editável (textos, fotos, preços, pratos, secções, aspeto, horário). Só carrega com `index.html?editar` depois de entrar no painel |
| `painel/index.html` | Entrada do dono (PWA). Pede o código e abre o site em modo edição. Código da demo: **1234** |
| `data/menu-data.js` | Ementa original (81 pratos, tirada do site atual, com os erros corrigidos), fotos iniciais, logótipo e ligação da Uber Eats. `"orders": false` = sem pedidos no site |
| `img/` | Fotos e logótipo copiados do site atual (dhimanskebabpizza.pt); algumas fotos de pratos estão partidas no site deles e não vieram |
| `data/store.js` | A única parte que fala com os dados (inclui textos, aspeto e o rascunho do modo edição). É a peça que muda na fase 2 |

**Para testar no PC:** abre `painel/index.html`, entra com 1234 e o site abre em modo edição. Toca num texto, foto ou preço, carrega em **Publicar** e abre `index.html` noutro separador: a alteração aparece.
As alterações ficam num rascunho até carregar em Publicar; "Pré-ver" mostra o site como o cliente o vê.
Nota: com os ficheiros abertos diretamente (file://) alguns browsers isolam os dados por ficheiro; para testar com segurança usa um servidor local ou o Netlify Drop.
Nesta demo os dados ficam guardados no browser, por isso só funciona no mesmo computador.

## App ou site? Decisão: site que se instala como app (PWA)

O painel é uma página web feita para o telemóvel. O dono abre o link uma vez e carrega em "Adicionar ao ecrã principal". A partir daí aparece um ícone igual ao de uma app, abre em ecrã inteiro e sem a barra do browser.

Porque não uma app da App Store / Play Store:
- **Custo e burocracia:** a Apple cobra 99 $/ano e revê cada versão; a Google cobra 25 $. Com uma PWA não há nada disto.
- **Um só código para todos os clientes:** o painel do Dhiman's, da pastelaria e da barbearia é o mesmo, só mudam os dados.
- **Atualizações na hora:** corriges um erro e todos os clientes têm a versão nova no dia seguinte, sem passar por lojas.
- **Funciona em iPhone e Android** com o mesmo trabalho.

Só faria sentido uma app nativa mais tarde, se precisarmos de algo que a PWA não faça bem (por exemplo, impressora de talões ligada por Bluetooth).

## Como vai funcionar de verdade (fase 2)

```
 Telemóvel do dono                    Base de dados (Supabase)            Clientes
 ┌──────────────┐   guarda alteração   ┌───────────────────────┐   lê    ┌──────────────┐
 │ Painel (PWA) │ ───────────────────▶ │ negócios, categorias, │ ◀────── │ Site público │
 │ login + PIN  │                      │ pratos, horários,     │         │ dhimans...pt │
 └──────────────┘   fotos ───────────▶ │ fotos (storage)       │         └──────────────┘
                                       └───────────────────────┘
```

- **Supabase** (plano grátis para começar): base de dados, login e armazenamento de fotos num só serviço.
- **Um negócio = uma linha na tabela `negocios`.** Todos os clientes partilham a mesma plataforma; cada dono só consegue mexer nos seus dados (regras de segurança da base de dados, "RLS").
- **Sites alojados no Cloudflare Pages ou Netlify** (grátis), cada um com o domínio do cliente.
- **Mudança no código:** só o `data/store.js` passa a ler e gravar no Supabase em vez do browser. O resto do site e do painel fica igual.

## Fases

1. **Agora (feito):** demo completa para mostrar ao Dhiman's no telemóvel.
2. **Pôr a demo online:** arrastar a pasta para o Netlify Drop para ter um link e mostrar no telemóvel na visita.
3. **Base de dados:** ligar o Supabase, login a sério (email + código), fotos no armazenamento.
4. **Extras para vender:** aviso do pedido no WhatsApp do restaurante, pedidos com estado ("recebido", "pronto"), versão em inglês.

## Confirmar com o restaurante
- Domingo: o site atual diz "segunda a sábado", por isso pus domingo fechado.
- Se fazem entregas próprias (por agora o site só fala em levantar).
- Fotos dos pratos: o dono pode tirá-las no painel; o site atual tem fotos que podemos pedir para usar.
