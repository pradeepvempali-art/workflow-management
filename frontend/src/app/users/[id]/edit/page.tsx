
import EditUserModal from "./edit-user-modal";
import EditUserForm from "./edit-user-form";

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <EditUserModal>
      <EditUserForm userId={id} />
    </EditUserModal>
  );
}
