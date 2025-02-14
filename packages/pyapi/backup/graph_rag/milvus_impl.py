import asyncio
import os
from tqdm.asyncio import tqdm as tqdm_async
from dataclasses import dataclass
import numpy as np
from lightrag.utils import logger
from lightrag.base import BaseVectorStorage, StorageNameSpace
from lightrag.utils import EmbeddingFunc, logger

from pymilvus import MilvusClient


@dataclass
class MilvusVectorDBStorge(BaseVectorStorage):
    @staticmethod
    def create_collection_if_not_exist(
        client: MilvusClient, collection_name: str, **kwargs
    ):
        if client.has_collection(collection_name):
            return
        client.create_collection(
            collection_name, max_length=64, id_type="string", **kwargs
        )

    def __post_init__(self):
        print('MilvusVectorDBStorge __post_init__')
        self._client = MilvusClient(
            uri=os.environ.get(
                "MILVUS_URI",
                os.path.join(self.global_config["working_dir"], "milvus_lite.db"),
            ),
            user=os.environ.get("MILVUS_USER", ""),
            password=os.environ.get("MILVUS_PASSWORD", ""),
            token=os.environ.get("MILVUS_TOKEN", ""),
            db_name=os.environ.get("MILVUS_DB_NAME", ""),
        )
        self._max_batch_size = self.global_config["embedding_batch_num"]
        MilvusVectorDBStorge.create_collection_if_not_exist(
            self._client,
            self.namespace,
            dimension=self.embedding_func.embedding_dim,
        )

    async def upsert(self, data: dict[str, dict]):
        print('MilvusVectorDBStorge upsert', data)
        logger.info(f"Inserting {len(data)} vectors to {self.namespace}")
        if not len(data):
            logger.warning("You insert an empty data to vector DB")
            return []
        list_data = [
            {
                "id": k,
                **{k1: v1 for k1, v1 in v.items() if k1 in self.meta_fields},
            }
            for k, v in data.items()
        ]
        contents = [v["content"] for v in data.values()]
        batches = [
            contents[i : i + self._max_batch_size]
            for i in range(0, len(contents), self._max_batch_size)
        ]

        async def wrapped_task(batch):
            result = await self.embedding_func(batch)
            pbar.update(1)
            return result

        embedding_tasks = [wrapped_task(batch) for batch in batches]
        pbar = tqdm_async(
            total=len(embedding_tasks), desc="Generating embeddings", unit="batch"
        )
        embeddings_list = await asyncio.gather(*embedding_tasks)

        embeddings = np.concatenate(embeddings_list)
        for i, d in enumerate(list_data):
            d["vector"] = embeddings[i]
        results = self._client.upsert(collection_name=self.namespace, data=list_data)
        return results

    async def query(self, query, top_k=5):
        embedding = await self.embedding_func([query])
        
        print(query)
        # Optimized search parameters
        search_params = {
            "metric_type": "COSINE",
            "params": {
                "nprobe": 10,     # Number of clusters to search
                "ef": 64,         # Size of candidate set
                "radius": 0.5,    # Similarity threshold
                "range_filter": 100  # Range filter threshold
            }
        }
            
        results = self._client.search(
            collection_name=self.namespace,
            data=embedding,
            limit=top_k,
            output_fields=list(self.meta_fields),
            search_params=search_params,
        )
        print('MilvusVectorDBStorge query', results)
        
        return [
            {**dp["entity"], "id": dp["id"], "distance": dp["distance"]}
            for dp in results[0]
        ]

    async def delete(self, ids: list):
        """Delete vectors by their IDs

        Args:
            ids: List of vector IDs to delete
        """
        logger.info(f"Deleting {len(ids)} vectors from {self.namespace}")
        if not ids:
            return
        
        try:
            self._client.delete(
                collection_name=self.namespace,
                pks=ids
            )
            logger.debug(f"Successfully deleted {len(ids)} vectors")
        except Exception as e:
            logger.error(f"Error deleting vectors: {str(e)}")
            raise e

    async def delete_by_filter(self, filter_expr: str):
        """Delete vectors based on a filter expression

        Args:
            filter_expr: Filter expression in Milvus format (e.g. "field_name == value")
        """
        logger.info(f"Deleting vectors from {self.namespace} with filter: {filter_expr}")
        try:
            # First get the IDs of vectors matching the filter
            results = self._client.query(
                collection_name=self.namespace,
                filter=filter_expr,
                output_fields=["id"]
            )
            
            if not results:
                logger.debug("No vectors found matching the filter")
                return
            
            # Extract IDs from results
            ids_to_delete = [r["id"] for r in results]
            logger.debug(f"Found {len(ids_to_delete)} vectors to delete")
            
            # Delete the vectors
            await self.delete(ids_to_delete)
            
        except Exception as e:
            logger.error(f"Error in delete_by_filter: {str(e)}")
            raise e

    async def delete_entity(self, entity_name: str):
        """Delete vectors related to a specific entity

        Args:
            entity_name: Name of the entity to delete
        """
        logger.info(f"Deleting vectors for entity {entity_name} from {self.namespace}")
        try:
            filter_expr = f'entity_name == "{entity_name}"'
            await self.delete_by_filter(filter_expr)
        except Exception as e:
            logger.error(f"Error deleting entity vectors: {str(e)}")
            raise e

    async def delete_entity_relation(self, entity_name: str):
        """Delete relationship vectors related to a specific entity

        Args:
            entity_name: Name of the entity whose relationships should be deleted
        """
        logger.info(f"Deleting relationship vectors for entity {entity_name} from {self.namespace}")
        try:
            # Delete relationships where entity is either source or target
            src_filter = f'src_id == "{entity_name}"'
            tgt_filter = f'tgt_id == "{entity_name}"'
            
            await self.delete_by_filter(src_filter)
            await self.delete_by_filter(tgt_filter)
            
        except Exception as e:
            logger.error(f"Error deleting entity relationship vectors: {str(e)}")
            raise e
