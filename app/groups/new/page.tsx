// Create-group page shell.

import CreateGroupForm from "./create-group-form";

export default function NewGroupPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">Create a group</h1>
      <CreateGroupForm />
    </div>
  );
}
