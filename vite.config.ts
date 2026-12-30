import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 주소가 https://sssungsik.github.io/MTS/ 이므로 저장소 이름과 같아야 한다
export default defineConfig({ base: '/MTS/', plugins: [react()] })
