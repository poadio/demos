import { Jouer } from '@/components/jouer';

type Props = { params: Promise<{ code: string }> };

export const generateMetadata = async ({ params }: Props) => ({ title: `Jouer, partie ${(await params).code}` });

/** /jouer/482913 : le téléphone d'un joueur */
export default async function Page({ params }: Props) {
  return <Jouer code={(await params).code} />;
}
