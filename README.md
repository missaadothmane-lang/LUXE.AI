
## Stack IA PFA e-commerce

- Recherche intelligente: Sentence Transformers + Qdrant
- Recommandation produits: Qdrant avec fallback local
- Chatbot IA: Gemini API
- Recherche par photo: similarité des vecteurs de couleurs et de contours avec Pillow

Configuration backend:

```env
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
SENTENCE_TRANSFORMERS_LOCAL_ONLY=true
QDRANT_URL=
QDRANT_API_KEY=
QDRANT_COLLECTION=products
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

Si `QDRANT_URL` est vide, le backend utilise un Qdrant en memoire quand `qdrant-client` est installe. `SENTENCE_TRANSFORMERS_LOCAL_ONLY=true` evite de bloquer l'API si le modele Hugging Face n'est pas encore telecharge. Si les dependances IA ou `GEMINI_API_KEY` manquent, les endpoints gardent un fallback local.

La recherche par photo est accessible depuis le catalogue. Si le frontend est déployé séparément, définissez `CATALOG_IMAGE_ORIGIN` côté backend avec l’origine publique du frontend pour que l’API puisse lire ses images de produits. Les photos importées pour la recherche sont traitées le temps de la requête.
