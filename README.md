
## Stack IA PFA e-commerce

- Recherche intelligente: Sentence Transformers + Qdrant
- Recommandation produits: Qdrant avec fallback local
- Chatbot IA: Gemini API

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
