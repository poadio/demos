import { Fragment } from 'react';

/** Noms techniques d'un texte traduit (variables, fichiers, commandes) mis en <code> */
const TECH =
  /(POAD_[A-Z_]+|[\w./[\]-]+\.(?:toml|local|example|tsx|ts|json|svg)\b|poad (?:init|start|run kc)|bun start|<SignedIn>|@poadio\/ui-react|user_metadata\.\w+|secure_password_change|src\/app\b)/g;

export function Rich({ text }: { text: string }) {
  const parts = text.split(TECH);
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <code key={i}>{p}</code> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}
