"""Custom exceptions for service layer.

This module defines all service-specific exceptions used across the application.
Each exception type corresponds to a specific service and error condition.
"""

class ServiceError(Exception):
    """Base exception for all service-related errors."""
    pass

class AgentNotFoundError(ServiceError):
    """Raised when an agent is not found.
    
    This exception is raised when attempting to perform operations on
    an agent that does not exist or has been deleted.
    """
    pass

class AgentOperationError(ServiceError):
    """Raised when an agent operation fails.
    
    This exception is raised when an operation on an agent fails,
    such as initialization, configuration, or deletion.
    """
    pass

class DocumentTypeError(ServiceError):
    """Raised when document type is not supported.
    
    This exception is raised when attempting to process a document
    with an unsupported file type or invalid format.
    """
    pass

class DocumentProcessingError(ServiceError):
    """Raised when document processing fails.
    
    This exception is raised when a document cannot be processed,
    such as during reading, parsing, or content extraction.
    """
    pass

class MemoryOperationError(ServiceError):
    """Raised when a memory operation fails.
    
    This exception is raised when operations on agent memory fail,
    such as adding, retrieving, or clearing memories.
    """
    pass

class SessionOperationError(ServiceError):
    """Raised when a session operation fails.
    
    This exception is raised when session-related operations fail,
    such as creation, deletion, or configuration.
    """
    pass 