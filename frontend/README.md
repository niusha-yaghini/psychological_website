# Ravankook frontend

Use [the project setup](../README.md). Vite 7 and React 18, strict port 5173. Run npm.cmd ci, npm.cmd run lint, npm.cmd test, then npm.cmd run build here. For the real-browser suite build with VITE_API_BASE_URL=/api and run npm.cmd run test:browser from backend with isolated MySQL. The selector branch requires Vite DEV and VITE_DEMO=true. No provider secrets belong in this application.

## Original template notes

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh
