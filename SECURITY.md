# Security

Hamle has no server: the app is a folder of static files, and games stay in the browser. Accounts exist only if the person who hosts a copy connects their own Supabase project.

If you find a problem, please use *Report a vulnerability* on the Security tab of this repository, or write to the address on [the portfolio](https://diyargt94.github.io/#contact). Please do not open a public issue for it.

The page runs under a content security policy that allows only its own scripts. The bundle in `web/dist` is rebuilt and compared at every change, and every step of the workflows is fixed to one commit.
