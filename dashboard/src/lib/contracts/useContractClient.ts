/**
 * useContractClient — unified React hook that exposes all three contract
 * clients to UI components.
 *
 * Usage:
 *   const { trustora, sbtRegistry, zkVerifier } = useContractClient()
 *   const credential = await trustora.getCredential(1n)
 */

import { useMemo } from 'react'
import * as trustora from './trustora'
import * as sbtRegistry from './sbtRegistry'
import * as zkVerifier from './zkVerifier'

export interface ContractClient {
  trustora: typeof trustora
  sbtRegistry: typeof sbtRegistry
  zkVerifier: typeof zkVerifier
}

export function useContractClient(): ContractClient {
  // Memoised so component re-renders don't produce new object references.
  return useMemo(
    () => ({ trustora, sbtRegistry, zkVerifier }),
    [],
  )
}
