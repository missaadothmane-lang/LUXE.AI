import Card from "@/components/Card";

type EmptySectionProps = {
  title: string;
  description: string;
};

export default function EmptySection({ title, description }: EmptySectionProps) {
  return (
    <div>
      <Card className="p-8">
        <p className="text-sm text-slate-500 dark:text-slate-400">This workspace is ready for API integration, filters, forms, and reporting widgets.</p>
      </Card>
    </div>
  );
}
