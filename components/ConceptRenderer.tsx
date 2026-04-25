type Props = {
  english: string;
};

export function ConceptRenderer({ english }: Props) {
  return (
    <article className="panel">
      <p className="leading-relaxed whitespace-pre-line m-0">{english}</p>
    </article>
  );
}
