/**
 * Environment configuration with validation
 * Centralizes all environment variable access to ensure consistency and prevent runtime errors
 */

interface EnvConfig {
  STELLAR_NETWORK: string;
  STELLAR_RPC_URL: string;
  CONTRACT_TRUSTORA: string;
  CONTRACT_SBT_REGISTRY: string;
  CONTRACT_ZK_VERIFIER: string;
}

/**
 * Validates and returns environment configuration
 * Throws descriptive errors if required variables are missing
 */
function validateEnv(): EnvConfig {
  const requiredVars = [
    'VITE_STELLAR_NETWORK',
    'VITE_STELLAR_RPC_URL',
    'VITE_CONTRACT_TRUSTORA',
    'VITE_CONTRACT_SBT_REGISTRY',
    'VITE_CONTRACT_ZK_VERIFIER',
  ];

  const missingVars = requiredVars.filter(varName => {
    const value = import.meta.env[varName];
    return typeof value !== 'string' || !value.trim() || value.startsWith('<');
  });

  if (missingVars.length > 0) {
    if (import.meta.env.PROD) {
      throw new Error(
        `[Trustora] Missing required production environment variables: ${missingVars.join(', ')}.`
      );
    }

    console.warn(
      `[Trustora] Missing env vars: ${missingVars.join(', ')}. Using development defaults.`
    );
  }

  const network = import.meta.env.VITE_STELLAR_NETWORK?.trim();
  const rpcUrl = import.meta.env.VITE_STELLAR_RPC_URL?.trim();

  if (import.meta.env.PROD && network && !['testnet', 'mainnet', 'futurenet', 'standalone'].includes(network)) {
    throw new Error(
      `[Trustora] Invalid VITE_STELLAR_NETWORK "${network}". Expected testnet, mainnet, futurenet, or standalone.`
    );
  }

  return {
    STELLAR_NETWORK: network ?? 'testnet',
    STELLAR_RPC_URL: rpcUrl ?? 'https://soroban-testnet.stellar.org',
    CONTRACT_TRUSTORA: import.meta.env.VITE_CONTRACT_TRUSTORA?.trim() ?? '',
    CONTRACT_SBT_REGISTRY: import.meta.env.VITE_CONTRACT_SBT_REGISTRY?.trim() ?? '',
    CONTRACT_ZK_VERIFIER: import.meta.env.VITE_CONTRACT_ZK_VERIFIER?.trim() ?? '',
  };
}

// Validate and export the configuration
export const env = validateEnv();

// Export individual values for convenience
export const {
  STELLAR_NETWORK,
  STELLAR_RPC_URL,
  CONTRACT_TRUSTORA,
  CONTRACT_SBT_REGISTRY,
  CONTRACT_ZK_VERIFIER,
} = env;