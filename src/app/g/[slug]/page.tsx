import GalleryApp from '@/components/GalleryApp';
export default function SharedGallery({ params }: { params: { slug: string } }) { return <GalleryApp slug={params.slug} />; }
