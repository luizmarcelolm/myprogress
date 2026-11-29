export function EmptyScreen({ title }: { title: string }) {
  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">{title}</h1>
      <p className="text-muted-foreground">Esta tela chega nas próximas etapas.</p>
    </>
  );
}
