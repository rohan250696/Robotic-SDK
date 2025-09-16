import { Contract, ContractFactory, Signer } from 'ethers';
import { BlockchainError, BlockchainTransaction } from '../types';

/**
 * ContractManager handles smart contract interactions
 * Supports deployment, calling functions, and sending transactions
 */
export class ContractManager {
  private networkManager: any; // Will be injected
  private signer: Signer | null = null;

  constructor(networkManager: any) {
    this.networkManager = networkManager;
  }

  /**
   * Set the signer for transactions
   */
  public setSigner(signer: Signer): void {
    this.signer = signer;
  }

  /**
   * Deploy a new contract
   */
  public async deployContract(
    abi: any[],
    bytecode: string,
    constructorArgs: any[] = [],
    gasLimit?: number
  ): Promise<{
    contract: Contract;
    address: string;
    transaction: BlockchainTransaction;
  }> {
    if (!this.signer) {
      throw new BlockchainError(
        'No signer set. Please set a signer before deploying contracts.',
        'NO_SIGNER_SET'
      );
    }

    try {
      const factory = new ContractFactory(abi, bytecode, this.signer);
      
      // Estimate gas if not provided
      let deployGasLimit = gasLimit;
      if (!deployGasLimit) {
        try {
          const gasEstimate = await factory.getDeployTransaction(...constructorArgs).then((tx: any) => 
            this.signer!.estimateGas(tx)
          );
          deployGasLimit = Number(gasEstimate);
        } catch (error) {
          console.warn('Gas estimation failed, using default gas limit');
          deployGasLimit = 3000000; // Default gas limit
        }
      }

      // Deploy the contract
      const contract = await factory.deploy(...constructorArgs, {
        gasLimit: deployGasLimit
      });

      await contract.waitForDeployment();
      const address = await contract.getAddress();

      // Get deployment transaction details
      const deployTx = contract.deploymentTransaction();
      if (!deployTx) {
        throw new BlockchainError(
          'Failed to get deployment transaction',
          'DEPLOYMENT_TX_NOT_FOUND'
        );
      }

      const receipt = await deployTx.wait();
      if (!receipt) {
        throw new BlockchainError(
          'Failed to get deployment receipt',
          'DEPLOYMENT_RECEIPT_NOT_FOUND'
        );
      }

      const transaction: BlockchainTransaction = {
        hash: deployTx.hash,
        from: deployTx.from,
        to: deployTx.to || '',
        value: deployTx.value?.toString() || '0',
        gasUsed: receipt.gasUsed.toString(),
        gasPrice: deployTx.gasPrice?.toString() || '0',
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        timestamp: (await this.networkManager.getProvider().getBlock(receipt.blockNumber))?.timestamp || 0,
        status: 'confirmed'
      };

      return {
        contract: contract as any,
        address,
        transaction
      };
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to deploy contract: ${error.message}`,
        'CONTRACT_DEPLOYMENT_FAILED',
        { error: error.message, constructorArgs }
      );
    }
  }

  /**
   * Get contract instance
   */
  public getContract(address: string, abi: any[]): Contract {
    const provider = this.networkManager.getProvider();
    if (this.signer) {
      return new Contract(address, abi, this.signer);
    }
    return new Contract(address, abi, provider);
  }

  /**
   * Call a read-only contract function
   */
  public async callContractFunction(
    contractAddress: string,
    abi: any[],
    functionName: string,
    args: any[] = []
  ): Promise<any> {
    try {
      const contract = this.getContract(contractAddress, abi);
      const contractMethod = contract[functionName];
      if (!contractMethod) {
        throw new BlockchainError(`Method ${functionName} not found on contract`, 'CONTRACT_METHOD_NOT_FOUND');
      }
      const result = await contractMethod(...args);
      return result;
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to call contract function ${functionName}: ${error.message}`,
        'CONTRACT_CALL_FAILED',
        { contractAddress, functionName, args, error: error.message }
      );
    }
  }

  /**
   * Send a transaction to a contract function
   */
  public async sendTransaction(
    contractAddress: string,
    abi: any[],
    functionName: string,
    args: any[] = [],
    value: bigint = 0n,
    gasLimit?: number
  ): Promise<BlockchainTransaction> {
    if (!this.signer) {
      throw new BlockchainError(
        'No signer set. Please set a signer before sending transactions.',
        'NO_SIGNER_SET'
      );
    }

    try {
      const contract = this.getContract(contractAddress, abi);
      
      // Estimate gas if not provided
      let txGasLimit = gasLimit;
      if (!txGasLimit) {
        try {
          const contractMethod = contract[functionName];
          if (!contractMethod) {
            throw new BlockchainError(`Method ${functionName} not found on contract`, 'CONTRACT_METHOD_NOT_FOUND');
          }
          const gasEstimate = await contractMethod.estimateGas(...args, { value });
          txGasLimit = Number(gasEstimate);
        } catch (error) {
          console.warn('Gas estimation failed, using default gas limit');
          txGasLimit = 300000; // Default gas limit for function calls
        }
      }

      // Send the transaction
      const contractMethod = contract[functionName];
      if (!contractMethod) {
        throw new BlockchainError(`Method ${functionName} not found on contract`, 'CONTRACT_METHOD_NOT_FOUND');
      }
      const tx = await contractMethod(...args, {
        value,
        gasLimit: txGasLimit
      });

      // Wait for confirmation
      const receipt = await tx.wait();
      if (!receipt) {
        throw new BlockchainError(
          'Failed to get transaction receipt',
          'TRANSACTION_RECEIPT_NOT_FOUND'
        );
      }

      const transaction: BlockchainTransaction = {
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        value: tx.value.toString(),
        gasUsed: receipt.gasUsed.toString(),
        gasPrice: tx.gasPrice?.toString() || '0',
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        timestamp: (await this.networkManager.getProvider().getBlock(receipt.blockNumber))?.timestamp || 0,
        status: 'confirmed'
      };

      return transaction;
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to send transaction to ${functionName}: ${error.message}`,
        'TRANSACTION_FAILED',
        { contractAddress, functionName, args, value: value.toString(), error: error.message }
      );
    }
  }

  /**
   * Get contract events
   */
  public async getContractEvents(
    contractAddress: string,
    abi: any[],
    eventName: string,
    fromBlock: number = 0,
    toBlock: number | 'latest' = 'latest'
  ): Promise<any[]> {
    try {
      const contract = this.getContract(contractAddress, abi);
      const eventFilter = contract.filters[eventName];
      if (!eventFilter) {
        throw new BlockchainError(`Event ${eventName} not found on contract`, 'CONTRACT_EVENT_NOT_FOUND');
      }
      const filter = eventFilter();
      const events = await contract.queryFilter(filter, fromBlock, toBlock);
      return events;
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to get contract events for ${eventName}: ${error.message}`,
        'EVENT_QUERY_FAILED',
        { contractAddress, eventName, fromBlock, toBlock, error: error.message }
      );
    }
  }

  /**
   * Get contract balance
   */
  public async getContractBalance(contractAddress: string): Promise<bigint> {
    try {
      const provider = this.networkManager.getProvider();
      return await provider.getBalance(contractAddress);
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to get contract balance: ${error.message}`,
        'BALANCE_QUERY_FAILED',
        { contractAddress, error: error.message }
      );
    }
  }

  /**
   * Get transaction status
   */
  public async getTransactionStatus(txHash: string): Promise<BlockchainTransaction | null> {
    try {
      const provider = this.networkManager.getProvider();
      const tx = await provider.getTransaction(txHash);
      if (!tx) {
        return null;
      }

      const receipt = await provider.getTransactionReceipt(txHash);
      const block = receipt ? await provider.getBlock(receipt.blockNumber) : null;

      return {
        hash: tx.hash,
        from: tx.from,
        to: tx.to || '',
        value: tx.value.toString(),
        gasUsed: receipt?.gasUsed.toString() || '0',
        gasPrice: tx.gasPrice?.toString() || '0',
        blockNumber: receipt?.blockNumber || 0,
        blockHash: receipt?.blockHash || '',
        timestamp: block?.timestamp || 0,
        status: receipt ? 'confirmed' : 'pending'
      };
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to get transaction status: ${error.message}`,
        'TRANSACTION_STATUS_FAILED',
        { txHash, error: error.message }
      );
    }
  }

  /**
   * Wait for transaction confirmation
   */
  public async waitForTransaction(
    txHash: string,
    confirmations: number = 1,
    timeout: number = 60000
  ): Promise<BlockchainTransaction> {
    try {
      const provider = this.networkManager.getProvider();
      const receipt = await provider.waitForTransaction(txHash, confirmations, timeout);
      
      if (!receipt) {
        throw new BlockchainError(
          'Transaction timeout or not found',
          'TRANSACTION_TIMEOUT',
          { txHash, timeout }
        );
      }

      const tx = await provider.getTransaction(txHash);
      const block = await provider.getBlock(receipt.blockNumber);

      return {
        hash: receipt.hash,
        from: receipt.from,
        to: receipt.to,
        value: tx?.value.toString() || '0',
        gasUsed: receipt.gasUsed.toString(),
        gasPrice: tx?.gasPrice?.toString() || '0',
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        timestamp: block?.timestamp || 0,
        status: 'confirmed'
      };
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to wait for transaction: ${error.message}`,
        'TRANSACTION_WAIT_FAILED',
        { txHash, confirmations, timeout, error: error.message }
      );
    }
  }
}
