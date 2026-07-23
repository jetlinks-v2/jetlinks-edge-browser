import { createApp } from 'vue'
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import App from './App.vue'
import './styles/tokens.css'
import './styles/app.css'

createApp(App).use(Antd).mount('#app')
