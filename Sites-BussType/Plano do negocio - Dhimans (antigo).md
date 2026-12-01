# Plano do site do Dhiman's

Cópia de 18 nov 2026. A versão viva (que podes editar e comentar) está em https://claude.ai/artifact/JjhV3jA3ryyBNjfdshRZ8j

## Resumo

Vendes ao Dhiman's um site informativo que o dono muda sozinho, pelo telemóvel, sem saber programar. É o teu primeiro negócio: simples, perto de casa e sem contratos complicados.

| Decisão | O que ficou combinado |
| --- | --- |
| Cliente | Um restaurante da tua zona: Dhiman's Kebab & Pizza, Porto Alto |
| O que se vende | Site informativo com modo edição (textos, fotos, preços, horário, aspeto) |
| Pedidos | Não há pedidos no site. Botão "Pedir já" leva à Uber Eats, que eles já usam |
| Como se cobra | Uma vez só, sem mensalidade |
| Preço | Entre 50 € e 100 €, a negociar na visita |
| Custos mensais | 0 €: Supabase e Cloudflare nos planos grátis |
| Dono do site | Tudo fica para o restaurante: domínio, contas e dados |
| Domínio | O dono (ou quem gere o domínio) põe o site no endereço que já têm |
| Suporte | Tu ajudas no que for preciso, de forma informal |
| Portefólio | Repositório privado com o site real, público com dados de exemplo |

## Onde estamos

O site e o modo edição estão feitos e testados no browser, no computador e no telemóvel. Falta a demonstração online e, depois da venda, guardar as alterações na internet.

| Ficheiro | Para que serve |
| --- | --- |
| index.html | O site que os clientes veem |
| painel/index.html | Entrada do dono: código 1234, abre o site em modo edição |
| vitrine.html | Montra para a visita: telemóvel e computador lado a lado |
| editor.js, editor.css | O modo edição |
| data/menu-data.js | A ementa e as fotos iniciais |
| data/store.js | Onde se guardam os dados. É o único ficheiro que muda quando entrar o Supabase |
| PLANO.md | Notas técnicas |

O que o dono já consegue fazer sozinho:

- Mudar qualquer texto tocando nele
- Trocar e enquadrar fotos (capa, pratos, secções), com estilos de luz e cor
- Mudar preços escrevendo na tabela; juntar, apagar e mover pratos e secções
- Marcar pratos como esgotados ou "da casa"
- Fechar o dia, pôr um aviso no topo, mudar o horário
- Escolher cor, fundo, cantos e tipo de letra
- Desfazer, pré-ver como cliente e publicar

Limite atual: antes do Supabase, as alterações ficam só no aparelho onde foram feitas.

## Fase 1: demonstração e visita

O objetivo da visita é o dono ver o site dele e mudar ele próprio um preço à tua frente. Faz tudo no mesmo telemóvel, porque antes do Supabase as alterações só ficam nesse aparelho.

### Preparar (antes da visita)

- [ ] Fotos e logótipo do site atual já na demonstração (feito pelo Claude)
- [ ] Criar conta grátis no Netlify com o teu email (fica tua, é só para mostrar)
- [ ] Ir a app.netlify.com/drop e arrastar a pasta dhimans inteira; guardar o link que aparece
- [ ] Abrir o link no teu telemóvel, entrar em /painel com 1234 e confirmar que tudo funciona
- [ ] No modo edição, Mais → Repor o original, para começar a visita limpo
- [ ] Ter o telemóvel carregado e com dados móveis (não depender do Wi-Fi do restaurante)

### Guião da visita (10 minutos)

1. Apresenta-te: és da zona e fizeste um site novo para eles, com as fotos e a ementa deles.
2. Mostra o site como cliente: abertura, "Pedir já" a abrir a Uber Eats, ementa com preços, horário.
3. Abre /painel, escreve 1234 e dá o telemóvel ao dono.
4. Pede-lhe que mude um preço e que toque no título para o reescrever.
5. Mostra "Hoje" (fechado hoje, aviso no topo) e "Aspeto" (cor, letra).
6. Carrega em Pré-ver: o dono vê o resultado como cliente.
7. Só no fim fala de preço.

### Perguntas a fazer ao dono

- Quem fez o site atual e quem tem o acesso ao Cloudflare do domínio?
- Os preços do site são os do balcão? Na Uber Eats são diferentes?
- Domingo está fechado? Fazem entregas próprias, além da Uber Eats?
- Autoriza que mostres o site como exemplo do teu trabalho?

## Fase 2: depois do sim

Só depois de a venda estar certa é que ligas o Supabase, para as alterações do dono ficarem visíveis para todos. Custa 0 € e fica em nome do restaurante.

- [ ] Combinar o preço e como pagam (em mão, MB Way ou transferência); de preferência metade no início
- [ ] Pedir um email do restaurante (ou criar um, por exemplo dhimans.site@gmail.com, com a palavra-passe guardada pelo dono)
- [ ] Com esse email, criar a conta grátis no Supabase (supabase.com) e um projeto chamado dhimans
- [ ] Pedir ao Claude: "liga o site ao Supabase". Ele cria as tabelas, o espaço para as fotos e muda só o data/store.js
- [ ] Trocar o código 1234 por um login a sério: o email do dono e um código que chega por email
- [ ] Passar a ementa e as fotos da demonstração para o Supabase
- [ ] Confirmar com o dono os dados que faltam: preços ao balcão, domingo, morada, redes sociais
- [ ] Testar: o dono muda um preço no telemóvel dele e tu vês a mudança no teu

Limite do plano grátis do Supabase: o projeto entra em pausa se passar uma semana sem nenhuma visita. Um restaurante com clientes todos os dias não chega lá.

## Fase 3: entrega e domínio

O domínio dhimanskebabpizza.pt já está gerido no Cloudflare, por isso o site novo vai para o Cloudflare Pages (grátis) e o endereço fica igual. Quem tem o login desse Cloudflare tem de fazer, ou autorizar, estes passos.

- [ ] Descobrir quem tem o acesso ao Cloudflare (o dono ou quem fez o site atual)
- [ ] Guardar uma cópia do site atual antes de mexer, para poder voltar atrás
- [ ] No Cloudflare: Workers & Pages → Criar → Pages → enviar a pasta do site
- [ ] Em Custom domains, juntar dhimanskebabpizza.pt e www.dhimanskebabpizza.pt
- [ ] Manter o Google Analytics deles no site novo (o Claude junta a etiqueta G-98BKXB78Y1)
- [ ] Abrir o endereço no telemóvel e no computador e confirmar que aparece o site novo
- [ ] Entregar ao dono: o endereço do painel, como entrar, e uma folha de uma página com "como mudar um preço, uma foto, o horário"
- [ ] Ajudar o dono a pôr o painel no ecrã principal do telemóvel (Adicionar ao ecrã principal)

Se ninguém tiver o acesso ao Cloudflare, o dono pode recuperá-lo pelo registo do domínio .pt (quem o registou recebe os emails).

## Fase 4: suporte

O suporte é informal: o dono dá-te um toque e tu ajudas. Para não perderes o controlo, aponta cada pedido num sítio (uma nota no telemóvel chega).

| Quando o dono pede… | O que fazes |
| --- | --- |
| Mudar um preço, texto, foto ou horário | Mostras-lhe onde se faz no modo edição, uma vez |
| Esqueceu o código ou não consegue entrar | Envias-lhe um código novo pelo Supabase |
| Algo deixou de funcionar | Corriges (pede ajuda ao Claude com o erro e uma captura de ecrã) |
| Uma coisa nova (galeria, pedidos, outra língua) | Combinas um valor à parte, se quiseres |

Uma vez por mês, durante os primeiros meses, abre o site e confirma que está tudo bem. Assim o Supabase também nunca entra em pausa.

## Fase 5: portefólio e próximos clientes

Depois de entregar, transforma este site num modelo que reutilizas: o próximo restaurante custa-te muito menos trabalho.

- [ ] Criar conta no GitHub (se ainda não tens)
- [ ] Repositório privado "dhimans-site" com o site real
- [ ] Repositório público "site-restaurante-editavel" com um restaurante inventado e fotos de exemplo, mais um README com capturas de ecrã
- [ ] Pedir ao dono uma frase de recomendação e autorização para usar o link como exemplo
- [ ] Fazer uma lista de 5 a 10 restaurantes da zona sem site ou com site fraco
- [ ] Para cada um, preparar a demonstração com as fotos e a ementa deles antes de bater à porta: é o que convence

Quando fizeres o segundo cliente, revisita o preço: com o modelo pronto, o trabalho é menor, mas o valor para o dono é o mesmo.

## Preço e riscos

O preço é a tua escolha: 50 € a 100 €. Para um primeiro cliente faz sentido, mas fica abaixo do que um site com modo edição costuma custar em Portugal (centenas de euros). Decide antes da visita qual é o teu mínimo e não desces dele.

| Risco | Como evitas |
| --- | --- |
| Na visita, a alteração "não aparece" noutro telemóvel | Faz a demonstração toda no mesmo aparelho; explica que fica online depois da venda |
| Ninguém tem o acesso ao Cloudflare | Pergunta logo na visita; plano B: recuperar pelo registo do domínio .pt |
| Preços do site diferentes dos da Uber Eats | Nota "Preços ao balcão" e confirmar com o dono |
| O dono não usa o modo edição e pede-te tudo | Na entrega, ele faz 3 alterações sozinho à tua frente |
| Fotos grandes enchem o espaço | O site já reduz as fotos; no Supabase grátis cabem centenas |
| Suporte sem fim, de graça | Aponta os pedidos; coisas novas podem ser cobradas à parte |

### Lista rápida

- [ ] Demonstração com fotos deles, online no Netlify
- [ ] Visita feita e preço combinado
- [ ] Supabase ligado em nome do restaurante
- [ ] Site no domínio dhimanskebabpizza.pt
- [ ] Dono treinado e com o painel no telemóvel
- [ ] Pagamento recebido
- [ ] Repositórios no GitHub e próximo restaurante escolhido
