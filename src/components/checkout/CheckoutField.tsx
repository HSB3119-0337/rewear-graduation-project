export function CheckoutField({
  label,
  type = "text",
  value,
  onChange,
  required,
  placeholder,
  autoComplete,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="tracking-luxe mb-1 block text-xs text-sage-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full border-b border-border bg-transparent py-2.5 text-base outline-none transition focus:border-foreground"
      />
    </label>
  );
}

export function CheckoutFileField({
  label,
  file,
  onChange,
}: {
  label: string;
  file: File | null;
  onChange: (f: File | null) => void;
}) {
  return (
    <label className="block">
      <span className="tracking-luxe mb-2 block text-xs text-sage-foreground">{label}</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        className="w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-foreground file:px-4 file:py-2 file:text-xs file:text-background"
      />
      {file && (
        <p className="mt-1 text-xs text-muted-foreground">
          Đã chọn: {file.name} ({Math.round(file.size / 1024)} KB)
        </p>
      )}
    </label>
  );
}
