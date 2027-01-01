import { Animer } from '@/components/animer';

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ quiz?: string }> };

export const generateMetadata = async ({ params }: Props) => ({ title: `Partie ${(await params).code}` });

/** /animer/482913?quiz=sciences : le grand écran */
export default async function Page({ params, searchParams }: Props) {
  return <Animer code={(await params).code} quiz={(await searchParams).quiz ?? ''} />;
}
