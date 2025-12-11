# Task 1.1: Initializing the Project

**Objective:** Scaffold the initial project structure with Next.js, integrate the Convex backend, and set up Shadcn/UI for component-based UI development.

This guide will walk you through the initial setup commands. We are using Bun as the runtime and package manager for its speed.

---

### Step 1: Create the Next.js Application

First, we'll create a new Next.js application using `bun`, the fast all-in-one JavaScript toolkit.

Execute the following command in your terminal:

```bash
bunx create-next-app@latest screen-agent-dashboard
```

This command will prompt you with several questions to configure your Next.js project. For this MVP, we recommend the following selections:

- **TypeScript?** Yes
- **ESLint?** Yes
- **Tailwind CSS?** Yes (This is required by Shadcn/UI)
- **`src/` directory?** Yes
- **App Router?** Yes (This is the modern standard for Next.js)
- **Import alias?** `@/*` (You can keep the default)

After the command finishes, navigate into the newly created project directory:

```bash
cd screen-agent-dashboard
```

**Verification:**
Run `bun dev` in your terminal. You should see the default Next.js welcome page when you open `http://localhost:3000` in your browser.

---

### Step 2: Integrate Convex

Next, we'll add the Convex real-time backend to the project.

Run the following command in the root of your `screen-agent-dashboard` directory:

```bash
bunx convex dev
```

This single command handles all the initial setup for Convex:

1.  It will prompt you to log in to your Convex account or create a new one.
2.  It will create a new Convex project for you.
3.  It creates a `convex/` directory in your project, where you'll define your backend schema and functions.
4.  It creates a `.env.local` file containing the `CONVEX_DEPLOYMENT` URL, which connects your frontend to your new Convex backend.

**Important:** The `bunx convex dev` process will keep running in your terminal. It watches for changes in your `convex/` directory and instantly deploys them to your development backend. **You will need to open a new terminal window or tab** for the subsequent commands.

**Verification:**
Your terminal running `bunx convex dev` should show a message like `Connected to project "your-project-name"`. The presence of the `convex/` directory and the `.env.local` file also confirms the setup was successful.

For more details, refer to the [official Convex documentation](https://docs.convex.dev/home).

---

### Step 3: Initialize Shadcn/UI

Finally, let's set up Shadcn/UI. This is not a component library but a collection of reusable components that you copy into your own project. The `init` command sets up the necessary configuration and utilities.

Run the `init` command using `bun x`:

```bash
bun x shadcn-ui@latest init
```

You will be asked a series of questions to configure Shadcn/UI. Here are the recommended answers based on our project structure:

- **Which style would you like to use?** Default
- **Which color would you like to use as base color?** Slate
- **Where is your global CSS file?** `src/app/globals.css`
- **Would you like to use CSS variables for colors?** Yes
- **Where is your `tailwind.config.js` located?** `tailwind.config.ts` (or `.js` if you selected that)
- **Configure the import alias for components?** `@/components`
- **Configure the import alias for utils?** `@/lib/utils`
- **Are you using React Server Components?** Yes

This command will automatically:
- Add necessary dependencies like `tailwindcss-animate` and `lucide-react`.
- Update your `tailwind.config.ts` with Shadcn/UI's theme settings.
- Create a `lib/utils.ts` file with a `cn` utility function for merging Tailwind classes.
- Create a `components.json` file to keep track of your settings.

**Verification:**
Check your `package.json` to see the new dependencies. Verify that `tailwind.config.ts` and `src/app/globals.css` have been modified with new styles and variables.

For more details, refer to the [official Shadcn/UI documentation](https://ui.shadcn.com/docs/installation).

---

At this point, your project is fully scaffolded and ready for the next phase of development.