<p align="center">
	<img src="assets/visuals/dexu-logo-cutout-to-dark.png" alt="Dexu" width="300">
</p>

<p align="center"><strong>Monte. Explore. Conecte.</strong></p>

# Planeje um time que faça sentido para a sua jornada

Dexu é o lugar para transformar uma ideia de time em um plano de campanha claro, válido e seu.

Escolha seus Pokémon, descubra como obtê-los, monte seus golpes e veja o que o time realmente oferece. Tudo pensado para quem quer voltar a uma aventura clássica sem abrir várias abas para conferir se cada escolha é possível.

## Mais do que montar um time

Um bom time começa muito antes da batalha. Ele precisa caber no jogo que você está jogando, no momento da campanha em que você está e nas possibilidades que o jogo realmente oferece.

O Dexu ajuda você a:

- **Encontrar escolhas possíveis** para a sua versão e para o momento da campanha.
- **Entender como obter cada Pokémon**, incluindo condições importantes de horário, local, evolução e reprodução.
- **Escolher habilidades e golpes elegíveis** sem depender de suposições ou listas genéricas.
- **Visualizar a cobertura do time** e perceber o impacto de cada troca de golpe.
- **Equilibrar ataque e defesa** com explicações que mostram de onde cada vantagem vem.
- **Planejar as capacidades de campo** que os golpes escolhidos levam para a aventura.

O resultado não é uma nota automática nem uma receita pronta. É uma visão honesta das possibilidades para você tomar decisões melhores.

## Trinta e cinco jogos, o contexto de cada jornada

| Geração | Versões internacionais | Recorte da campanha |
|---|---|---|
| I | Red, Blue, Yellow | Antes do primeiro Campeão |
| II | Gold, Silver, Crystal | Antes do primeiro confronto com Red |
| III | Ruby, Sapphire, Emerald, FireRed, LeafGreen | Antes do primeiro Campeão |
| IV | Diamond, Pearl, Platinum, HeartGold, SoulSilver | Antes do primeiro Campeão ou de Red, conforme o jogo |
| V | Black, White, Black 2, White 2 | Antes do desfecho da história (B/W) ou de Iris (B2/W2) |
| VI | X, Y, Omega Ruby, Alpha Sapphire | Antes do primeiro Campeão |
| VII | Sun, Moon, Ultra Sun, Ultra Moon, Let’s Go Pikachu, Let’s Go Eevee | Antes do primeiro Campeão |
| VIII | Sword, Shield, Brilliant Diamond, Shining Pearl, Legends: Arceus | Antes do primeiro Campeão ou do desfecho da história, conforme o jogo |
| IX | Scarlet, Violet, Legends: Z-A | Antes do primeiro desfecho da história, sem DLC |

A Pokédex nacional reúne as **1.025 espécies das gerações I–IX** e permite filtrar por geração, tipo ou versão. O filtro de versão mantém a Pokédex Nacional ou o elenco compatível auditado da edição, quando não existe Pokédex Nacional no próprio jogo, sem confundir essa lista com a Pokédex regional ou a campanha; a opção **Só obtíveis na campanha** restringe aos candidatos comprovados. A Pokédex do Team Builder sempre respeita esse recorte. Golpes compatíveis, mas sem acesso confirmado, não entram como escolhas válidas. As descrições por versão têm resumos adaptados automaticamente em português, não oficiais, com referência à fonte histórica. As 38 edições disponíveis têm cobertura das linhas de descrição correspondentes à sua época. Em edições futuras, resumos ainda em preparação exibem a indicação de indisponibilidade, em vez de reutilizar texto de outro jogo.

A cobertura respeita a tabela histórica de tipos do jogo, as categorias de golpe da geração e os recursos de campo específicos. As animações são as originais das versões que possuem arquivos animados auditados; há alternativa estática para a preferência de movimento reduzido. Na geração VI são usados os renders estáticos da própria edição, não animações de outros jogos. Em Sun e Moon, o fallback identificado é o ícone da geração VII, pois o modelo específico da edição não foi verificado. Ultra Sun/Moon e Let’s Go usam modelos GIF do próprio grupo quando disponíveis, carregados sob intenção ou detalhe, com ícones estáticos para movimento reduzido. Na geração VIII, os renders WebP derivados dos arquivos de cada edição são carregados apenas sob intenção ou no detalhe; o ícone estático nativo é o padrão da lista. Scarlet e Violet incluem o índice regional e a espécie adicional Perrserker comprovada na campanha; Z-A inclui o índice regional comprovado, sem presumir compatibilidade de outras espécies. Os renders WebP da geração IX seguem a mesma política de carga sob intenção. Legends: Arceus e Legends: Z-A usam catálogo e regras próprias; a cobertura exibe tipos base e não simula ordem de ações, Agile/Strong, dano ou atributos.

## Seu time, do seu jeito

Crie times de zero a seis membros, repita espécies quando isso fizer parte da sua ideia e configure cada membro com sua variante, habilidade quando aplicável e até quatro golpes.

À medida que você constrói, a análise acompanha suas decisões. O time pode estar incompleto sem deixar de ser útil: você já consegue enxergar caminhos, lacunas e possibilidades desde o primeiro membro.

Se uma informação for corrigida no futuro, suas escolhas não desaparecem. Elas continuam visíveis, com o motivo da mudança, para que você possa revisar o plano com consciência.

## Feito para jogar e rejogar

Seus times ficam organizados para você retomar a aventura quando quiser. Dê nomes às suas ideias, abra seus times de qualquer versão na biblioteca global e exporte uma ficha para impressão ou PDF. Os dados ficam separados por jogo neste navegador, sem converter automaticamente os times.

O Dexu acompanha o jeito como as pessoas realmente jogam: testando combinações, mudando de ideia e encontrando uma nova solução no caminho.

## Desenvolvimento

`npm ci` instala as dependências. Use `npm run dev` para iniciar, `npm run typecheck` para conferir tipos, `npm run test:data` para auditar fontes e `npm test` para executar os testes do navegador. O CI audita dependências e dados, compila e testa automaticamente cada PR e a main; os testes do navegador executam o build real em um servidor de teste restrito ao localhost.

[Arquitetura multijogo e fontes de dados](docs/research/domain-multijogo.md) · [Interface e sprites originais](docs/research/ui-multijogo.md).

Dexu é um projeto de fãs, não afiliado a Nintendo, Game Freak ou The Pokémon Company. Marcas e sprites pertencem aos respectivos titulares. 

## Uma promessa simples

Menos conferência espalhada. Mais clareza para montar o time que você quer levar até o fim.

**Dexu: suas escolhas, dentro das regras da sua jornada.**

<p align="center">
	<img src="assets/visuals/dexu-icon-cutout.png" alt="Ícone do Dexu" width="72">
</p>
