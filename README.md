# Barbearia Marvidan

Site institucional da Barbearia Marvidan: apresentação, portfólio, serviços com preços, horários de funcionamento e agendamento online.

Feito só com HTML, CSS e JavaScript, sem frameworks e sem etapa de build.

## Estrutura

| Arquivo | O que tem |
|---|---|
| `index.html` | Estrutura da página: topo, abertura, portfólio, serviços, horários, agendamento e rodapé |
| `style.css` | Cores, fontes, layout e versão para celular |
| `script.js` | Serviços, horários, calendário, agendamento, cancelar/remarcar, carrossel e efeitos |

## Como abrir

Abra o `index.html` no navegador. Para testar como um site de verdade, rode um servidor local na pasta:

```
python -m http.server 8000
```

e acesse `http://localhost:8000`.

## Como editar

- **Serviços, preços e horários de funcionamento:** listas no começo do `script.js`.
- **Fotos do portfólio:** lista `portfolio` no `script.js`; as fotos ficam em `portfolio/1.jpg` a `portfolio/8.jpg`.
- **Foto da fachada:** salve como `fachada.jpg` na raiz do projeto.
- **Logo em imagem:** veja o comentário no topo do `index.html`.
- **Endereço, telefone e redes sociais:** rodapé do `index.html`.
- **Cores:** variáveis no começo do `style.css` (`--marrom`, `--creme`, `--verde`, `--perigo`).

## Paleta

| Nome | Cor |
|---|---|
| Marrom | `#432818` |
| Creme | `#ffe6a7` |
| Verde | `#333d29` |

Fontes: Cormorant Garamond (logo), Montserrat (títulos) e Poppins (texto), carregadas do Google Fonts.

## Limitações atuais

O agendamento ainda é uma demonstração: as reservas ficam salvas só no navegador de quem agendou, e os horários ocupados são de exemplo. Para funcionar de verdade, as reservas precisam ser guardadas num servidor ou banco de dados.
