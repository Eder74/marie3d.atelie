# Mariê 3D Ateliê: catálogo

Loja online dos clientes: catálogo, carrinho, envio e acompanhamento de pedido.

Abra `public/index.html` para experimentar. Sem o Firebase configurado, os pedidos ficam só no seu navegador.

## Preencher

O banco de dados é criado no outro projeto do ateliê. Faça aquele primeiro.

- `.firebaserc`: o ID do projeto no Firebase.
- `public/firebase-config.js`: os dados do app Web, iguais aos do outro projeto.
- `public/config.js`: WhatsApp e Instagram.

## Publicar

Com o Node.js instalado:

```
npm install -g firebase-tools
firebase login
firebase deploy
```

O catálogo fica no endereço principal: `https://ID-DO-PROJETO.web.app`.

## Subir no GitHub

Crie um repositório vazio e envie **o conteúdo desta pasta** (não o .zip). Pelo site: **Add file > Upload files** e arraste tudo. Pelo terminal:

```
git init
git add .
git commit -m "Primeira versão"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/marie3d-catalogo.git
git push -u origin main
```

Para o GitHub publicar sozinho a cada alteração, rode `firebase init hosting:github` nesta pasta e responda que **não** quer sobrescrever o `index.html`.
