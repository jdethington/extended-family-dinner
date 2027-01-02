// Toast: floating confirmation message, top center.

export default function Toast({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="fixed top-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#7c2d12] px-6 py-3 font-medium text-[#fff7ed] shadow-lg"
    >
      {message}
    </div>
  );
}
