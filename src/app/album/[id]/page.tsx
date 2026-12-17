import { AlbumExperience } from "@/components/AlbumExperience";

export default async function AlbumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AlbumExperience albumId={id} />;
}
