# Step 1: Use a base Linux image
FROM ubuntu:22.04

# Step 2: Set environment variables to avoid interactive prompts
ENV DEBIAN_FRONTEND=noninteractive

# Step 3: Update package lists and install necessary tools
# We install curl first, which is needed to download the Node.js setup script.
RUN apt-get update && \
    apt-get install -y curl build-essential python3 default-jdk tini && \
    apt-get clean

# --- FIX: Install a modern version of Node.js ---
# This uses the official setup script from NodeSource to add the repository for Node.js 18.
RUN curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
# Now, when we install nodejs, we get the modern version.
RUN apt-get install -y nodejs

# Step 4: Set the working directory inside the container
WORKDIR /app

# Step 5: Copy package.json and package-lock.json
COPY package*.json ./

# Step 6: Install Node.js dependencies
RUN npm install

# Step 7: Copy the rest of the microservice's source code
COPY . .

# Step 8: Drop root. Submitted code runs as this user, which owns only /app
# (where index.js creates the per-job directories) and nothing else in the image.
# The UID is deliberately unusual. The process cap in runProcess.js is counted per
# UID across the whole host, not per container, so sharing a common UID such as
# 1001 (which GitHub's runners use) lets unrelated processes use up the allowance
# and every g++ and javac then fails to start.
RUN useradd --create-home --uid 52741 runner && chown -R runner:runner /app
USER runner

# Step 9: Expose the port the compiler service runs on
EXPOSE 5001

# Step 10: Run under tini as PID 1. A killed submission reparents its surviving
# children to PID 1, and node only reaps the children it spawned itself, so
# without an init they pile up as zombies that hold slots against the process
# limit and eventually make every compile fail with "Resource temporarily
# unavailable". tini reaps them.
ENTRYPOINT [ "/usr/bin/tini", "--" ]

# Step 11: Define the command to run the application
CMD [ "node", "index.js" ]
