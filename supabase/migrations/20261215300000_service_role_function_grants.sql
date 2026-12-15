-- The service role (server-side admin client) runs the same triggers as everyone
-- else, and Postgres checks execute rights on every function a trigger or check
-- expression names. Hosted projects have no default grants, so without these the
-- service role could not update profiles or creator data (found while seeding
-- sample creators on hireforit-dev). The service role already bypasses RLS, so
-- this widens nothing.
grant execute on function
  public.is_admin(),
  public.is_active_user(),
  public.owns_creator(uuid),
  public.creator_is_public(uuid),
  public.owns_service(uuid),
  public.service_is_public(uuid),
  public.package_service(uuid),
  public.same_creator(uuid, uuid),
  public.creator_publish_gaps(uuid),
  public.my_creator_contact(),
  public.share_plan(uuid)
to service_role;
