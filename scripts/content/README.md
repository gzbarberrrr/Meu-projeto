# Importar conteúdo (receitas, exercícios e treinos)

O conteúdo é preparado pela equipa num ficheiro JSON e validado antes de entrar na base de dados.

```bash
npm run content:import -- conteudo.json --check     # só valida
npm run content:import -- conteudo.json             # grava como rascunho (não aparece às utilizadoras)
npm run content:import -- conteudo.json --publish   # publica
```

O que é verificado:

- todos os textos existem em pt-PT e em pt-BR;
- nenhum texto tem expressões proibidas (secção 3) nem palavras em inglês;
- as kcal batem certo com os macros (4 kcal/g de proteína e hidratos, 9 kcal/g de gordura, tolerância de 15%);
- cada ingrediente tem versão comum ou uma versão por região;
- para publicar: cada receita tem imagem própria e revisão da nutricionista (`reviewed_by`), cada treino tem imagem e
  cada exercício tem vídeo ou imagem. A base de dados também recusa publicar sem isto.

Unidades: `g`, `ml`, `un`, `tbsp` (colher de sopa), `tsp` (colher de chá), ou `null` com `quantity: null` para "q.b.".
Secções do supermercado: `produce`, `meat_fish`, `dairy`, `bakery`, `pantry`, `frozen`, `other`.

Forma do ficheiro (um elemento de cada, encurtado):

```json
{
  "recipes": [{
    "slug": "sopa-de-lentilhas-e-abobora",
    "title": { "pt-PT": "…", "pt-BR": "…" },
    "summary": { "pt-PT": "…", "pt-BR": "…" },
    "portions": { "pt-PT": "1 palma de proteína · ½ prato de legumes", "pt-BR": "…" },
    "instructions": { "pt-PT": ["Passo 1", "Passo 2"], "pt-BR": ["…"] },
    "meal_types": ["dinner"],
    "kcal": 320, "protein_g": 17, "carbs_g": 48, "fat_g": 6, "fiber_g": 14, "calcium_mg": 90,
    "prep_minutes": 30, "servings": 2,
    "suitable_for": ["vegetarian"], "benefits": ["fiber"], "helps_symptoms": ["insomnia"], "regions": ["PT", "BR"],
    "image_url": "https://…", "reviewed_by": "Nome da nutricionista",
    "ingredients": [
      { "position": 1, "name": { "pt-PT": "Lentilhas vermelhas", "pt-BR": "Lentilha vermelha" }, "quantity": 160, "unit": "g", "region": null, "section": "pantry" }
    ]
  }],
  "exercises": [{
    "slug": "sentar-e-levantar-da-cadeira",
    "name": { "pt-PT": "…", "pt-BR": "…" }, "instructions": { "pt-PT": "…", "pt-BR": "…" },
    "easier_version": { "pt-PT": "…", "pt-BR": "…" }, "harder_version": null,
    "video_url": "https://…", "image_url": "https://…", "unsuitable_for": []
  }],
  "workouts": [{
    "slug": "forca-para-comecar-20",
    "title": { "pt-PT": "…", "pt-BR": "…" }, "description": { "pt-PT": "…", "pt-BR": "…" },
    "category": "strength", "level": "absolute_beginner", "duration_minutes": 20, "low_energy_friendly": false,
    "unsuitable_for": [], "image_url": "https://…",
    "exercises": [{ "exercise": "sentar-e-levantar-da-cadeira", "sets": 3, "reps": 10, "rest_seconds": 60 }]
  }]
}
```
