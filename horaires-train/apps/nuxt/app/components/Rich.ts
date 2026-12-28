import { defineComponent, h, type PropType } from 'vue';

/** Noms techniques d'un texte traduit (variables, fichiers, commandes) mis en <code> */
const TECH =
  /(POAD_[A-Z_]+|[\w./[\]-]+\.(?:toml|local|example|vue|ts|json|svg)\b|poad (?:init|start|run kc)|bun start|<SignedIn>|@poadio\/ui-vue|user_metadata\.\w+|secure_password_change|route\.params|app\/pages\b)/g;

export default defineComponent({
  name: 'Rich',
  props: { text: { type: String as PropType<string>, required: true } },
  setup(props) {
    return () => props.text.split(TECH).map((p, i) => (i % 2 ? h('code', p) : p));
  },
});
