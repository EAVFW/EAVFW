# For a coding agent

Read `README.md` first: it says which function and which file belong to each task.

1. Take the names of entities, attributes, views and forms from the app's manifest, not from this
   example.
2. Copy the nearest file here and change how it looks. Keep the calls to the hooks.
3. Do not fetch, check, save or translate errors yourself. Look for the hook first.
4. Import only from `@eavfw/core`, `@eavfw/core/kit` and `@eavfw/manifest`, never from a path inside
   them.
5. Say it when the server has to change. A change of the manifest in the app does not reach it.

Try this before you are done: search and press Back, filter by a lookup and see that the right records
are there, save with a required field empty, save when the
server says no, leave with unsaved changes by a link and by Back, delete, and sign in as a user
without the role.
